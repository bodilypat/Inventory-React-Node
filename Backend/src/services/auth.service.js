/*
 * Inventory Management System
 * Authentication business rules and transactions
 * Backend/src/services/auth.service.js
 */

const createAuthService = ({ User, bcrypt, jwt, config = {} }) => {
	if (!User || !bcrypt || !jwt) {
		throw new TypeError('User, bcrypt, and jwt dependencies are required');
	}

	const secret = config.jwtSecret || process.env.JWT_SECRET;
	if (!secret) throw new Error('JWT_SECRET must be configured');

	const expiresIn = config.jwtExpiresIn || process.env.JWT_EXPIRES_IN || '1h';
	const saltRounds = Number(config.saltRounds || process.env.BCRYPT_SALT_ROUNDS || 12);

	const httpError = (message, statusCode) =>
		Object.assign(new Error(message), { statusCode });

	const publicUser = (user) => {
		const value = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
		delete value.password;
		delete value.passwordHash;
		delete value.refreshToken;
		return value;
	};

	const createAccessToken = (user) => jwt.sign(
		{ sub: String(user.id), role: user.role },
		secret,
		{ expiresIn }
	);

	const withTransaction = async (operation) => {
		const sequelize = User.sequelize;
		if (!sequelize || typeof sequelize.transaction !== 'function') return operation();
		return sequelize.transaction((transaction) => operation(transaction));
	};

	return {
		async register({ name, email, password } = {}) {
			if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
				throw httpError('Email and password are required', 400);
			}
			if (password.length < 8) throw httpError('Password must be at least 8 characters', 400);

			const normalizedEmail = email.trim().toLowerCase();
			if (!normalizedEmail) throw httpError('A valid email is required', 400);

			return withTransaction(async (transaction) => {
				const existing = await User.findOne({
					where: { email: normalizedEmail },
					...(transaction && { transaction }),
				});
				if (existing) throw httpError('An account with this email already exists', 409);

				const hashedPassword = await bcrypt.hash(password, saltRounds);
				const user = await User.create(
					{ name: name && name.trim(), email: normalizedEmail, password: hashedPassword },
					...(transaction ? [{ transaction }] : [])
				);

				return { user: publicUser(user), accessToken: createAccessToken(user) };
			});
		},

		async login({ email, password } = {}) {
			if (!email || !password) throw httpError('Email and password are required', 400);

			const user = await User.findOne({ where: { email: email.trim().toLowerCase() } });
			const passwordHash = user && (user.password || user.passwordHash);
			const validPassword = passwordHash && await bcrypt.compare(password, passwordHash);
			if (!validPassword) throw httpError('Invalid email or password', 401);

			return { user: publicUser(user), accessToken: createAccessToken(user) };
		},

		async authenticate(token) {
			if (!token) throw httpError('Authentication token is required', 401);

			let payload;
			try {
				payload = jwt.verify(token, secret);
			} catch (_) {
				throw httpError('Invalid or expired authentication token', 401);
			}

			const user = await User.findByPk(payload.sub);
			if (!user) throw httpError('Account not found', 401);
			return publicUser(user);
		},
	};
};

module.exports = createAuthService;
