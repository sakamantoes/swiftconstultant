import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

class Customer extends Model {}

Customer.init(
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
            validate: {
                len: [3, 32],
            },
        },
        passwordHash: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        emailVerifiedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        emailVerificationTokenHash: {
            type: DataTypes.STRING(64),
            allowNull: true,
        },
        emailVerificationExpiresAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        passwordResetTokenHash: {
            type: DataTypes.STRING(64),
            allowNull: true,
        },
        passwordResetExpiresAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: 'Customer',
        tableName: 'customers',
        timestamps: true,
        underscored: true,
        defaultScope: {
            attributes: {
                exclude: [
                    'passwordHash',
                    'emailVerificationTokenHash',
                    'emailVerificationExpiresAt',
                    'passwordResetTokenHash',
                    'passwordResetExpiresAt',
                ],
            },
        },
        indexes: [
            {
                unique: true,
                fields: ['email'],
            },
            {
                fields: ['phone'],
            },
        ],
    },
);

export { Customer };