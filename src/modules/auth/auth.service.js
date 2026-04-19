import { randomBytes, randomInt, scryptSync, timingSafeEqual, createHmac } from "node:crypto";

function serializeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
  };
}

export function createAuthService({ db, authConfig }) {
  function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");
    const derivedKey = scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${derivedKey}`;
  }

  function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(":")) return false;

    const [salt, key] = storedHash.split(":");
    const derivedKey = scryptSync(password, salt, 64);
    const storedKey = Buffer.from(key, "hex");

    return derivedKey.length === storedKey.length && timingSafeEqual(derivedKey, storedKey);
  }

  function signJwt(payload) {
    const headerSegment = Buffer.from(
      JSON.stringify({ alg: "HS256", typ: "JWT" }),
    ).toString("base64url");
    const payloadSegment = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = createHmac("sha256", authConfig.secretKey)
      .update(`${headerSegment}.${payloadSegment}`)
      .digest("base64url");

    return `${headerSegment}.${payloadSegment}.${signature}`;
  }

  function verifyJwt(token) {
    const [headerSegment, payloadSegment, signatureSegment] = token.split(".");
    if (!headerSegment || !payloadSegment || !signatureSegment) {
      throw new Error("Malformed token");
    }

    const expectedSignature = createHmac("sha256", authConfig.secretKey)
      .update(`${headerSegment}.${payloadSegment}`)
      .digest("base64url");

    const expectedBuffer = Buffer.from(expectedSignature);
    const actualBuffer = Buffer.from(signatureSegment);

    if (
      expectedBuffer.length !== actualBuffer.length ||
      !timingSafeEqual(expectedBuffer, actualBuffer)
    ) {
      throw new Error("Invalid token signature");
    }

    const payload = JSON.parse(Buffer.from(payloadSegment, "base64url").toString("utf8"));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      throw new Error("Token expired");
    }

    return payload;
  }

  function createAccessToken(payload) {
    const expiresAt =
      Math.floor(Date.now() / 1000) + authConfig.accessTokenExpireMinutes * 60;
    return signJwt({ ...payload, exp: expiresAt });
  }

  function findUserByUsername(username) {
    return db.prepare("SELECT * FROM users WHERE username = ?").get(username);
  }

  function findUserByEmail(email) {
    return db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  }

  function findUserById(id) {
    return db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  }

  function registerUser({ username, email, password, role = "learner", avatar = null }) {
    if (!username || !email || !password) {
      return { error: { status: 400, detail: "Username, email, and password are required" } };
    }

    if (findUserByUsername(username)) {
      return { error: { status: 400, detail: "Username already registered" } };
    }

    if (findUserByEmail(email)) {
      return { error: { status: 400, detail: "Email already registered" } };
    }

    const result = db
      .prepare("INSERT INTO users (username, email, hashed_password, role, avatar) VALUES (?, ?, ?, ?, ?)")
      .run(username, email, hashPassword(password), role, avatar);

    return { user: serializeUser(findUserById(result.lastInsertRowid)) };
  }

  function loginUser({ username, password }) {
    const user = findUserByUsername(username);
    if (!user || !verifyPassword(password, user.hashed_password)) {
      return {
        error: {
          status: 401,
          detail: "Incorrect username or password",
          headers: { "WWW-Authenticate": "Bearer" },
        },
      };
    }

    return {
      token: {
        access_token: createAccessToken({ sub: user.username }),
        token_type: "bearer",
        user: serializeUser(user),
      },
    };
  }

  function createPasswordReset(email) {
    const resetCode = String(randomInt(100000, 1000000));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    db.prepare("DELETE FROM password_resets WHERE email = ?").run(email);
    db.prepare("INSERT INTO password_resets (email, reset_code, created_at, expires_at) VALUES (?, ?, ?, ?)").run(
      email,
      resetCode,
      now.toISOString(),
      expiresAt.toISOString(),
    );

    return resetCode;
  }

  function verifyResetCode(email, resetCode) {
    const token = db
      .prepare("SELECT * FROM password_resets WHERE email = ? AND reset_code = ?")
      .get(email, resetCode);

    if (!token) return false;

    if (new Date(token.expires_at).getTime() < Date.now()) {
      db.prepare("DELETE FROM password_resets WHERE id = ?").run(token.id);
      return false;
    }

    return true;
  }

  function requestPasswordReset(email) {
    const user = findUserByEmail(email);
    if (!user) {
      return { error: { status: 404, detail: "Email not found" } };
    }

    return {
      resetCode: createPasswordReset(email),
      payload: { message: "Reset code sent to email" },
    };
  }

  function resetPassword({ email, resetCode, newPassword }) {
    if (!verifyResetCode(email, resetCode)) {
      return { error: { status: 400, detail: "Invalid or expired reset code" } };
    }

    const user = findUserByEmail(email);
    if (!user) {
      return { error: { status: 404, detail: "User not found" } };
    }

    db.prepare("UPDATE users SET hashed_password = ? WHERE id = ?").run(
      hashPassword(newPassword),
      user.id,
    );
    db.prepare("DELETE FROM password_resets WHERE email = ? AND reset_code = ?").run(
      email,
      resetCode,
    );

    return {
      payload: {
        message: "Password reset successfully",
        user: serializeUser(findUserById(user.id)),
      },
    };
  }

  function updateProfile(currentUser, { email, avatar, currentPassword, newPassword }) {
    if (newPassword) {
      if (!currentPassword) {
        return { error: { status: 400, detail: "Current password is required" } };
      }
      if (!verifyPassword(currentPassword, currentUser.hashed_password)) {
        return { error: { status: 400, detail: "Current password is incorrect" } };
      }
    }

    if (email) {
      const existing = db
        .prepare("SELECT id FROM users WHERE email = ? AND id != ?")
        .get(email, currentUser.id);
      if (existing) {
        return { error: { status: 400, detail: "Email already in use" } };
      }
    }

    db.prepare("UPDATE users SET email = ?, avatar = ?, hashed_password = ? WHERE id = ?").run(
      email ?? currentUser.email,
      avatar ?? currentUser.avatar,
      newPassword ? hashPassword(newPassword) : currentUser.hashed_password,
      currentUser.id,
    );

    return {
      payload: {
        user: serializeUser(findUserById(currentUser.id)),
        message: "Profile updated successfully",
      },
    };
  }

  function authenticateRequest(request) {
    const authHeader = request.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return {
        error: {
          status: 401,
          detail: "Could not validate credentials",
          headers: { "WWW-Authenticate": "Bearer" },
        },
      };
    }

    try {
      const payload = verifyJwt(authHeader.slice("Bearer ".length));
      const user = findUserByUsername(payload.sub);
      if (!user) throw new Error("User not found");
      return { user };
    } catch {
      return {
        error: {
          status: 401,
          detail: "Could not validate credentials",
          headers: { "WWW-Authenticate": "Bearer" },
        },
      };
    }
  }

  function upsertDemoUser({ username, email, password, role, avatar }) {
    const existing = findUserByUsername(username);
    const hashedPassword = hashPassword(password);

    if (existing) {
      db.prepare("UPDATE users SET email = ?, hashed_password = ?, role = ?, avatar = ? WHERE username = ?").run(
        email,
        hashedPassword,
        role,
        avatar,
        username,
      );
      return;
    }

    db.prepare("INSERT INTO users (username, email, hashed_password, role, avatar) VALUES (?, ?, ?, ?, ?)").run(
      username,
      email,
      hashedPassword,
      role,
      avatar,
    );
  }

  return {
    authenticateRequest,
    loginUser,
    registerUser,
    requestPasswordReset,
    resetPassword,
    serializeUser,
    updateProfile,
    upsertDemoUser,
    verifyResetCode,
  };
}
