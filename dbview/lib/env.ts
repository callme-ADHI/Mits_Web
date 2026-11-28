export const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://mits_readonly:readonly-secret-password-123@localhost:5432/mits_robotics?schema=public'
export const JWT_SECRET = process.env.JWT_SECRET || 'dbview-isolated-jwt-secret-key-at-least-32-chars!'
