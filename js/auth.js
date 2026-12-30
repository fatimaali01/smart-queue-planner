// Login and registration.
// Passwords are never stored. We store a salted PBKDF2 hash made with the
// browser's own Web Crypto API.

function toHex(bytes) {
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: text.encode(salt), iterations: 100000 }, key, 256);
  return toHex(new Uint8Array(bits));
}

async function addUser(name, email, password, role) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const user = { id: newId(), name, email, role, salt, hash: await hashPassword(password, salt) };
  db.users.push(user);
  return user;
}

// Returns an error message, or "" when the new account is fine.
function checkNewUser(name, email, password) {
  if (!/^[\p{L} .'-]{2,40}$/u.test(name)) return "Enter your name using letters only.";
  if (!/^\S+@\S+\.\S+$/.test(email)) return "Enter a valid email address.";
  if (password.length < 8) return "Use at least 8 characters for the password.";
  if (db.users.some(u => u.email === email)) return "This email already has an account. Log in instead.";
  return "";
}

async function findLogin(email, password) {
  const user = db.users.find(u => u.email === email);
  if (!user) return null;
  return (await hashPassword(password, user.salt)) === user.hash ? user : null;
}

// The session ends when the tab is closed.
function currentUser() {
  return db.users.find(u => u.id === Number(sessionStorage.getItem("userId"))) || null;
}
