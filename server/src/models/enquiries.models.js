import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';
import { Customer } from './customers.models.js';
import { User } from './auth.models.js';
import { ENQUIRY_CATEGORIES, REQUEST_STATUSES } from '../constants/requests.js';

class Enquiry extends Model {}

Enquiry.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        customerId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        reference: {
            type: DataTypes.STRING(40),
            allowNull: false,
            unique: true,
        },
        category: {
            type: DataTypes.ENUM(...ENQUIRY_CATEGORIES),
            allowNull: false,
        },
        subject: {
            type: DataTypes.STRING(180),
            allowNull: false,
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM(...REQUEST_STATUSES),
            allowNull: false,
            defaultValue: 'NEW',
        },
        assignedTo: {
            type: DataTypes.UUID,
            allowNull: true,
        },
        followUpAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: 'Enquiry',
        tableName: 'enquiries',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['reference'] },
            { fields: ['status', 'created_at'] },
            { fields: ['category'] },
        ],
    },
);

class EnquiryNote extends Model {}

EnquiryNote.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        enquiryId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        authorId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: { notEmpty: true },
        },
    },
    {
        sequelize,
        modelName: 'EnquiryNote',
        tableName: 'enquiry_notes',
        timestamps: true,
        underscored: true,
    },
);

Enquiry.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer', onDelete: 'RESTRICT' });
Enquiry.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignee', onDelete: 'SET NULL' });
Enquiry.hasMany(EnquiryNote, { foreignKey: 'enquiryId', as: 'notes', onDelete: 'CASCADE' });
EnquiryNote.belongsTo(Enquiry, { foreignKey: 'enquiryId', as: 'enquiry' });
EnquiryNote.belongsTo(User, { foreignKey: 'authorId', as: 'author', onDelete: 'RESTRICT' });

export { Enquiry, EnquiryNote };