import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';
import { User } from './auth.models.js';
import { Customer } from './customers.models.js';
import { Enquiry } from './enquiries.models.js';

class Notification extends Model {}

Notification.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        userId: { type: DataTypes.UUID, allowNull: false },
        type: { type: DataTypes.STRING(80), allowNull: false },
        title: { type: DataTypes.STRING(180), allowNull: false },
        message: { type: DataTypes.STRING(1000), allowNull: false },
        resourceType: { type: DataTypes.STRING(80), allowNull: true },
        resourceId: { type: DataTypes.UUID, allowNull: true },
        readAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: 'Notification',
        tableName: 'notifications',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['user_id', 'read_at', 'created_at'] }],
    },
);

class SystemSetting extends Model {}

SystemSetting.init(
    {
        key: { type: DataTypes.STRING(120), primaryKey: true, allowNull: false },
        value: { type: DataTypes.JSON, allowNull: false },
        isPublic: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        description: { type: DataTypes.STRING(300), allowNull: true },
    },
    { sequelize, modelName: 'SystemSetting', tableName: 'system_settings', timestamps: true, underscored: true },
);

class AuditLog extends Model {}

AuditLog.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        actorId: { type: DataTypes.UUID, allowNull: true },
        action: { type: DataTypes.STRING(12), allowNull: false },
        resourceType: { type: DataTypes.STRING(120), allowNull: false },
        resourceId: { type: DataTypes.STRING(120), allowNull: true },
        requestPath: { type: DataTypes.STRING(500), allowNull: false },
        ipAddress: { type: DataTypes.STRING(45), allowNull: true },
        userAgent: { type: DataTypes.STRING(500), allowNull: true },
        statusCode: { type: DataTypes.SMALLINT, allowNull: false },
    },
    {
        sequelize,
        modelName: 'AuditLog',
        tableName: 'audit_logs',
        timestamps: true,
        updatedAt: false,
        underscored: true,
        indexes: [{ fields: ['actor_id', 'created_at'] }, { fields: ['resource_type', 'created_at'] }],
    },
);

class ChatConversation extends Model {}

ChatConversation.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        visitorName: { type: DataTypes.STRING(160), allowNull: true },
        visitorEmail: { type: DataTypes.STRING(254), allowNull: true },
        customerId: { type: DataTypes.UUID, allowNull: true },
        enquiryId: { type: DataTypes.UUID, allowNull: true },
        assignedTo: { type: DataTypes.UUID, allowNull: true },
        status: { type: DataTypes.ENUM('OPEN', 'CLOSED'), allowNull: false, defaultValue: 'OPEN' },
        lastMessageAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: 'ChatConversation',
        tableName: 'chat_conversations',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['status', 'last_message_at'] }, { fields: ['assigned_to', 'status'] }],
    },
);

class ChatMessage extends Model {}

ChatMessage.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        conversationId: { type: DataTypes.UUID, allowNull: false },
        senderType: { type: DataTypes.ENUM('VISITOR', 'STAFF'), allowNull: false },
        senderId: { type: DataTypes.UUID, allowNull: true },
        message: { type: DataTypes.TEXT, allowNull: false },
        readAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: 'ChatMessage',
        tableName: 'chat_messages',
        timestamps: true,
        updatedAt: false,
        underscored: true,
        indexes: [{ fields: ['conversation_id', 'created_at'] }],
    },
);

class MediaAsset extends Model {}

MediaAsset.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        uploadedBy: { type: DataTypes.UUID, allowNull: false },
        publicId: { type: DataTypes.STRING(255), allowNull: false, unique: true },
        url: { type: DataTypes.STRING(2048), allowNull: false },
        originalFilename: { type: DataTypes.STRING(255), allowNull: false },
        format: { type: DataTypes.STRING(16), allowNull: false },
        bytes: { type: DataTypes.INTEGER, allowNull: false },
        width: { type: DataTypes.INTEGER, allowNull: false },
        height: { type: DataTypes.INTEGER, allowNull: false },
    },
    {
        sequelize,
        modelName: 'MediaAsset',
        tableName: 'media_assets',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['uploaded_by', 'created_at'] }],
    },
);

Notification.belongsTo(User, { foreignKey: 'userId', as: 'user', onDelete: 'CASCADE' });
User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
AuditLog.belongsTo(User, { foreignKey: 'actorId', as: 'actor', onDelete: 'SET NULL' });
ChatConversation.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignee', onDelete: 'SET NULL' });
ChatConversation.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer', onDelete: 'SET NULL' });
ChatConversation.belongsTo(Enquiry, { foreignKey: 'enquiryId', as: 'enquiry', onDelete: 'SET NULL' });
Customer.hasMany(ChatConversation, { foreignKey: 'customerId', as: 'chatConversations', onDelete: 'SET NULL' });
Enquiry.hasMany(ChatConversation, { foreignKey: 'enquiryId', as: 'chatConversations', onDelete: 'SET NULL' });
ChatConversation.hasMany(ChatMessage, { foreignKey: 'conversationId', as: 'messages', onDelete: 'CASCADE' });
ChatMessage.belongsTo(ChatConversation, { foreignKey: 'conversationId', as: 'conversation' });
MediaAsset.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader', onDelete: 'RESTRICT' });
User.hasMany(MediaAsset, { foreignKey: 'uploadedBy', as: 'mediaAssets' });

export { AuditLog, ChatConversation, ChatMessage, MediaAsset, Notification, SystemSetting };
