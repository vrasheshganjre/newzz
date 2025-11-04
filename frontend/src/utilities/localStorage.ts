export const loadTheme = () => {
  try {
    const serializedTheme = localStorage.getItem("theme");
    if (serializedTheme === null) return undefined;
    return JSON.parse(serializedTheme);
  } catch (err) {
    console.error("Error loading theme", err);
    return undefined;
  }
};

export const saveTheme = (theme: any) => {
  try {
    const serializedTheme = JSON.stringify(theme);
    localStorage.setItem("theme", serializedTheme);
  } catch (err) {
    console.error("Error saving theme", err);
  }
};
