import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';
import { Customer } from './customers.models.js';
import { User } from './auth.models.js';
import { REQUEST_STATUSES, REQUEST_TYPES } from '../constants/requests.js';

class ServiceRequest extends Model {}

ServiceRequest.init(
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
        type: {
            type: DataTypes.ENUM(...REQUEST_TYPES),
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM(...REQUEST_STATUSES),
            allowNull: false,
            defaultValue: 'NEW',
        },
        details: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        assignedTo: {
            type: DataTypes.UUID,
            allowNull: true,
        },
        externalReference: {
            type: DataTypes.STRING(120),
            allowNull: true,
        },
        followUpAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        confirmedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        isPaid: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
        sequelize,
        modelName: 'ServiceRequest',
        tableName: 'service_requests',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['reference'] },
            { fields: ['type', 'status', 'created_at'] },
            { fields: ['customer_id'] },
            { fields: ['assigned_to'] },
        ],
    },
);

class ServiceRequestStatusHistory extends Model {}

ServiceRequestStatusHistory.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        serviceRequestId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        changedBy: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        previousStatus: {
            type: DataTypes.ENUM(...REQUEST_STATUSES),
            allowNull: true,
        },
        newStatus: {
            type: DataTypes.ENUM(...REQUEST_STATUSES),
            allowNull: false,
        },
        note: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: 'ServiceRequestStatusHistory',
        tableName: 'service_request_status_history',
        timestamps: true,
        updatedAt: false,
        underscored: true,
        indexes: [{ fields: ['service_request_id', 'created_at'] }],
    },
);

class ServiceRequestNote extends Model {}

ServiceRequestNote.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        serviceRequestId: {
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
        modelName: 'ServiceRequestNote',
        tableName: 'service_request_notes',
        timestamps: true,
        underscored: true,
    },
);

ServiceRequest.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer', onDelete: 'RESTRICT' });
ServiceRequest.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignee', onDelete: 'SET NULL' });
ServiceRequest.hasMany(ServiceRequestStatusHistory, {
    foreignKey: 'serviceRequestId',
    as: 'statusHistory',
    onDelete: 'CASCADE',
});
ServiceRequestStatusHistory.belongsTo(ServiceRequest, { foreignKey: 'serviceRequestId', as: 'serviceRequest' });
ServiceRequestStatusHistory.belongsTo(User, { foreignKey: 'changedBy', as: 'actor', onDelete: 'RESTRICT' });
ServiceRequest.hasMany(ServiceRequestNote, {
    foreignKey: 'serviceRequestId',
    as: 'notes',
    onDelete: 'CASCADE',
});
ServiceRequestNote.belongsTo(ServiceRequest, { foreignKey: 'serviceRequestId', as: 'serviceRequest' });
ServiceRequestNote.belongsTo(User, { foreignKey: 'authorId', as: 'author', onDelete: 'RESTRICT' });

export { ServiceRequest, ServiceRequestNote, ServiceRequestStatusHistory };
