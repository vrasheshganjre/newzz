import os
from flask import Blueprint, request, session, redirect, abort, jsonify, current_app, make_response
from google.oauth2 import id_token
from google_auth_oauthlib.flow import Flow
import requests
from pip._vendor import cachecontrol
import google.auth.transport.requests
import jwt # PyJWT library
import datetime
from functools import wraps

# Tell the OAuthlib to allow 'http' for local development.
# This MUST be set before the 'flow' object is created.
os.environ['OAUTHLIB_INSECURE_TRANSPORT'] = '1'

# --- Blueprint Setup ---
auth = Blueprint("auth", __name__)

# --- Configuration ---
CLIENT_SECRET_FILE = 'client_secret.json'
REDIRECT_URI = "http://localhost:5000/auth/callback"
SCOPES = [
    "https://www.googleapis.com/auth/userinfo.profile", 
    "https://www.googleapis.com/auth/userinfo.email", 
    "openid"
]

# --- Google OAuth Flow ---
flow = Flow.from_client_secrets_file(
    CLIENT_SECRET_FILE,
    scopes=SCOPES,
    redirect_uri=REDIRECT_URI
)

# --- JWT Helper Functions ---
# (These functions are all correct)

def create_access_token(user_data):
    """Creates a short-lived access token."""
    payload = {
        'iat': datetime.datetime.utcnow(),
        'exp': datetime.datetime.utcnow() + datetime.timedelta(minutes=30), # 30 min expiry
        'sub': user_data['google_id'],
        'user': user_data # Embed user info in the token
    }
    return jwt.encode(
        payload, 
        current_app.config['SECRET_KEY'], 
        algorithm='HS256'
    )

def decode_token(token):
    """Decodes and validates a JWT."""
    try:
        return jwt.decode(
            token, 
            current_app.config['SECRET_KEY'], 
            algorithms=['HS256']
        )
    except jwt.ExpiredSignatureError:
        return None # Token expired
    except jwt.InvalidTokenError:
        return None # Invalid token

def jwt_required(f):
    """A decorator to protect routes with JWTs stored in cookies."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.cookies.get('access_token')
        if not token:
            return jsonify(logged_in=False, message="Missing token"), 401
        
        payload = decode_token(token)
        if not payload:
            return jsonify(logged_in=False, message="Invalid or expired token"), 401
        
        # Make the user data available to the route
        request.user = payload['user']
        return f(*args, **kwargs)
    return decorated_function

# --- Routes ---

@auth.route("/login", methods=["GET"])
def login():
    """
    Initiates Google login.
    This route is now hit directly by the browser.
    """
    authorization_url, state = flow.authorization_url(
        access_type="offline",
        prompt="consent"
    )
    # The session is used *only* for the duration of the OAuth state check
    session["state"] = state

    # --- THIS IS THE FIX ---
    # Instead of returning JSON, we redirect the user's browser
    # to Google. The `session["state"]` is saved in a cookie
    # that the browser will send back to /callback.
    return redirect(authorization_url)
    # -----------------------

@auth.route("/callback")
def callback():
    """
    Handles the Google callback.
    """
    # 1. Verify State
    if "state" not in session or session["state"] != request.args.get("state"):
        print(f"State mismatch: session['state']={session.get('state')} vs request.args['state']={request.args.get('state')}")
        abort(500, description="State mismatch. Please try logging in again.")
    
    # Clear the temporary state session
    session.pop("state", None)

    # 2. Fetch Token
    try:
        flow.fetch_token(authorization_response=request.url)
    except Exception as e:
        print(f"Error fetching token: {e}")
        abort(500, description="Error fetching token from Google.")

    # 3. Get Credentials and User Info
    credentials = flow.credentials
    request_session = requests.session()
    cached_session = cachecontrol.CacheControl(request_session)
    token_request = google.auth.transport.requests.Request(session=cached_session)

    try:
        id_info = id_token.verify_oauth2_token(
            id_token=credentials.id_token,
            request=token_request,
            audience=flow.client_config["client_id"]
        )
        
        # 4. Create User Data and JWT
        user_data = {
            "google_id": id_info.get("sub"),
            "name": id_info.get("name"),
            "email": id_info.get("email"),
            "picture": id_info.get("picture"),
        }
        
        access_token = create_access_token(user_data)

    except ValueError as e:
        print(f"Invalid token: {e}")
        abort(401, description="Invalid token.")

    # 5. Redirect Back to React, Setting Cookies
    # Make sure your REACT_APP_CALLBACK_URL is set in your Flask config
    # to your React app's URL (e.g., 'http://localhost:3000/')
    react_callback_url = current_app.config.get('REACT_APP_CALLBACK_URL', 'http://localhost:5173/')
    response = make_response(redirect(react_callback_url))
    
    # Set the JWT as an HttpOnly cookie
    response.set_cookie(
        'access_token',
        value=access_token,
        httponly=True,
        secure=current_app.config.get("SESSION_COOKIE_SECURE", False), # True in prod
        samesite=current_app.config.get("SESSION_COOKIE_SAMESITE", "Lax")
    )
    return response

@auth.route("/@me", methods=["GET"])
@jwt_required # Protect this route
def get_current_user():
    """
    This route is protected by our @jwt_required decorator.
    """
    return jsonify(logged_in=True, user=request.user)

@auth.route("/logout", methods=["POST"])
def logout():
    """
    Logs the user out by clearing the JWT cookie.
    """
    response = make_response(jsonify(message="Logged out successfully"))
    
    response.set_cookie(
        'access_token',
        value="",
        httponly=True,
        expires=0, # Expire immediately
        secure=current_app.config.get("SESSION_COOKIE_SECURE", False),
        samesite=current_app.config.get("SESSION_COOKIE_SAMESITE", "Lax")
    )
    return response