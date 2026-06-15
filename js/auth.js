(function () {
  "use strict";

  var ADMIN_USERNAME = "admin";
  var ADMIN_PASSWORD = "admin";

  function isAuthenticated() {
    var session = window.StorageService ? StorageService.getSession() : null;
    return Boolean(session && session.isAuthenticated && session.username === ADMIN_USERNAME);
  }

  function redirectToDashboard() {
    window.location.href = "/admin/dashboard";
  }

  function redirectToLogin() {
    window.location.href = "/admin";
  }

  function login(username, password) {
    if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
      return false;
    }

    StorageService.setSession({
      isAuthenticated: true,
      username: ADMIN_USERNAME,
      loggedInAt: new Date().toISOString()
    });

    return true;
  }

  function logout() {
    StorageService.clearSession();
    redirectToLogin();
  }

  function requireAuth() {
    if (!isAuthenticated()) {
      redirectToLogin();
    }
  }

  function bindLogoutButtons() {
    var logoutButtons = document.querySelectorAll("[data-logout]");
    logoutButtons.forEach(function (button) {
      if (button.dataset.boundLogout === "true") {
        return;
      }

      button.dataset.boundLogout = "true";
      button.addEventListener("click", function () {
        logout();
      });
    });
  }

  function initLoginPage() {
    var form = document.getElementById("login-form");
    if (!form) {
      return;
    }

    if (isAuthenticated()) {
      redirectToDashboard();
      return;
    }

    var usernameInput = document.getElementById("username");
    var passwordInput = document.getElementById("password");
    var errorOutput = document.getElementById("login-error");

    usernameInput.value = "";
    passwordInput.value = "";

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var username = usernameInput.value.trim();
      var password = passwordInput.value;

      if (!username || !password) {
        errorOutput.textContent = "Enter both username and password.";
        return;
      }

      if (!login(username, password)) {
        errorOutput.textContent = "Invalid credentials. Use admin / admin for the demo.";
        return;
      }

      errorOutput.textContent = "";
      redirectToDashboard();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.classList.contains("admin-login-page")) {
      initLoginPage();
    }

    if (document.body.classList.contains("dashboard-page")) {
      requireAuth();
      bindLogoutButtons();
    }
  });

  window.AuthService = {
    bindLogoutButtons: bindLogoutButtons,
    isAuthenticated: isAuthenticated,
    login: login,
    logout: logout,
    requireAuth: requireAuth
  };
})();
