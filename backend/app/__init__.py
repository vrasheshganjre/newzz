from flask import Flask
from flask_cors import CORS
from app.config import Config
from flask_apscheduler import APScheduler
from app.services.news_updater import news_updater

from app.utils.db import ping_db
from app.routes.news_routes import news
from app.routes.auth_routes import auth

# Initialize the scheduler
scheduler = APScheduler()

def create_app():
    """
    Application factory function. Creates and configures the Flask app.
    """
    # Initialize Flask App
    app = Flask(__name__)
    
    # Load configuration from the Config object (likely in app/config.py)
    app.config.from_object(Config)

    # Ping DB to ensure database connection is alive on startup
    ping_db()

    # Initialize the scheduler with the Flask app context
    scheduler.init_app(app)
    # Start the scheduler's background process
    scheduler.start()

    # Add a recurring job to the scheduler
    scheduler.add_job(
        id='news_updater',        # Unique ID for the job
        func=news_updater,        # The function to run
        trigger='interval',       # Type of trigger
        hours=1,                  # Run this job every 1 hour
    )

    # Example of a one-time task on startup (uncomment if needed)
    # This logic helps run a task once, even with the reloader enabled.
    # if not app.debug or os.environ.get("WERKZEUG_RUN_MAIN") == "true":
    # news_updater()

    # --- Register Blueprints ---
    # Modularize the app by registering routes from other files.
    # The 'news' blueprint will handle all routes prefixed with /news
    app.register_blueprint(news, url_prefix='/news')
    # The 'auth' blueprint will handle all routes prefixed with /auth
    app.register_blueprint(auth, url_prefix='/auth')

    # --- CORS Configuration ---
    # Enable Cross-Origin Resource Sharing (CORS) for the app.
    # This is essential for allowing your React frontend (on a different port)
    # to make requests to this backend.
    CORS(
        app,
        resources={r"/*": {"origins": "http://localhost:5173"}}, # Be explicit about all routes
        origins=["http://localhost:5173"],
        supports_credentials=True
    )
    # ---------------------------

    # Return the configured app instance
    return app

# --- Main Execution Block ---
# This block runs only when the script is executed directly (not imported)
if __name__ == '__main__':
    # Create the app instance using our factory
    app = create_app()
    # Run the app in debug mode on port 5000
    app.run(debug=True, port=5000)