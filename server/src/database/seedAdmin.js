import { sequelize } from '../config/db.js';
import { User } from '../models/auth.models.js';
import { hashPassword } from '../utils/password.js';
import { registerSchema } from '../validators/auth.schemas.js';

async function seedAdmin() {
    const adminDetails = registerSchema.safeParse({
        firstName: process.env.ADMIN_FIRST_NAME,
        lastName: process.env.ADMIN_LAST_NAME,
        email: process.env.ADMIN_EMAIL,
        phone: process.env.ADMIN_PHONE || undefined,
        password: process.env.ADMIN_PASSWORD,
    });

    if (!adminDetails.success) {
        const errors = adminDetails.error.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join('; ');
        throw new Error(`Invalid admin seed configuration: ${errors}`);
    }

    await sequelize.authenticate();

    const { firstName, lastName, email, phone, password } = adminDetails.data;
    const existingUser = await User.findOne({ where: { email } });

    if (existingUser) {
        throw new Error(`An account for ${email} already exists. No account was changed.`);
    }

    await User.create({
        firstName,
        lastName,
        email,
        phone,
        role: 'SUPER_ADMIN',
        passwordHash: await hashPassword(password),
        isActive: true,
        passwordChangedAt: new Date(),
    });

    console.log(`Admin login account created for ${email}.`);
}

try {
    await seedAdmin();
} catch (error) {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
} finally {
    await sequelize.close();
}
