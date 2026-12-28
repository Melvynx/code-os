// Apply the saved shadcn theme before first paint under the dashboard's same-origin script policy.
try {
  const theme = localStorage.getItem("code-os-theme") || "dark"
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.classList.toggle("dark", dark)
  document.documentElement.style.colorScheme = dark ? "dark" : "light"
} catch {
  // Keep the dark HTML default when the browser blocks storage.
}
