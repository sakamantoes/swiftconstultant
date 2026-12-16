import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';
import { STAFF_ROLES } from '../constants/roles.js';

class User extends Model {
    toJSON() {
        const values = { ...this.get() };
        delete values.passwordHash;
        return values;
    }
}

User.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        firstName: {
            type: DataTypes.STRING(80),
            allowNull: false,
            validate: {
                notEmpty: true,
                len: [1, 80],
            },
        },
        lastName: {
            type: DataTypes.STRING(80),
            allowNull: false,
            validate: {
                notEmpty: true,
                len: [1, 80],
            },
        },
        email: {
            type: DataTypes.STRING(254),
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true,
                notEmpty: true,
            },
            set(value) {
                this.setDataValue(
                    'email',
                    typeof value === 'string' ? value.trim().toLowerCase() : value,
                );
            },
        },
        phone: {
            type: DataTypes.STRING(32),
            allowNull: true,
        },
        role: {
            type: DataTypes.ENUM(...STAFF_ROLES),
            allowNull: false,
            defaultValue: 'CUSTOMER_SUPPORT',
        },
        specialties: {
            type: DataTypes.TEXT,
            allowNull: true,
            get() {
                const storedValue = this.getDataValue('specialties');
                if (Array.isArray(storedValue)) return storedValue;
                try {
                    const parsed = JSON.parse(storedValue || '[]');
                    return Array.isArray(parsed) ? parsed : [];
                } catch {
                    return [];
                }
            },
            set(value) {
                this.setDataValue('specialties', JSON.stringify(Array.isArray(value) ? value : []));
            },
        },
        passwordHash: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        lastLoginAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        passwordChangedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: 'User',
        tableName: 'users',
        timestamps: true,
        underscored: true,
    },
);

export { User };
