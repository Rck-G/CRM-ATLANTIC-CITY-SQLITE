/* Configuración pública de Firebase para Atlantic City CRM. */
window.firebaseConfig = {
  apiKey: "AIzaSyCKytrSmsloML9tAVaaQQ8V6HBbNuNOFto",
  authDomain: "crm-atlantic-city.firebaseapp.com",
  projectId: "crm-atlantic-city",
  storageBucket: "crm-atlantic-city.firebasestorage.app",
  messagingSenderId: "71181406838",
  appId: "1:71181406838:web:2d30bdb3fe090019a24557",
  measurementId: "G-ER8WJMJ669"
};
firebase.initializeApp(window.firebaseConfig);
window.firebaseAuth = firebase.auth();
