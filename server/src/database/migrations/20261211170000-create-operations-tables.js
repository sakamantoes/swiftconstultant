import { DataTypes } from 'sequelize';

const timestamps = () => ({
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
});

export async function up(queryInterface) {
    await queryInterface.createTable('notifications', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        user_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'CASCADE',
        },
        type: { type: DataTypes.STRING(80), allowNull: false },
        title: { type: DataTypes.STRING(180), allowNull: false },
        message: { type: DataTypes.STRING(1000), allowNull: false },
        resource_type: { type: DataTypes.STRING(80), allowNull: true },
        resource_id: { type: DataTypes.UUID, allowNull: true },
        read_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps(),
    });
    await queryInterface.addIndex('notifications', ['user_id', 'read_at', 'created_at'], {
        name: 'notifications_user_read_created_idx',
    });

    await queryInterface.createTable('system_settings', {
        key: { type: DataTypes.STRING(120), allowNull: false, primaryKey: true },
        value: { type: DataTypes.JSON, allowNull: false },
        is_public: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        description: { type: DataTypes.STRING(300), allowNull: true },
        ...timestamps(),
    });

    await queryInterface.createTable('audit_logs', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        actor_id: { type: DataTypes.UUID, allowNull: true },
        action: { type: DataTypes.STRING(12), allowNull: false },
        resource_type: { type: DataTypes.STRING(120), allowNull: false },
        resource_id: { type: DataTypes.STRING(120), allowNull: true },
        request_path: { type: DataTypes.STRING(500), allowNull: false },
        ip_address: { type: DataTypes.STRING(45), allowNull: true },
        user_agent: { type: DataTypes.STRING(500), allowNull: true },
        status_code: { type: DataTypes.SMALLINT, allowNull: false },
        created_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('audit_logs', ['actor_id', 'created_at'], {
        name: 'audit_logs_actor_created_idx',
    });
    await queryInterface.addIndex('audit_logs', ['resource_type', 'created_at'], {
        name: 'audit_logs_resource_created_idx',
    });

    await queryInterface.createTable('chat_conversations', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        visitor_name: { type: DataTypes.STRING(160), allowNull: true },
        visitor_email: { type: DataTypes.STRING(254), allowNull: true },
        assigned_to: {
            type: DataTypes.UUID,
            allowNull: true,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL',
        },
        status: { type: DataTypes.ENUM('OPEN', 'CLOSED'), allowNull: false, defaultValue: 'OPEN' },
        last_message_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps(),
    });
    await queryInterface.addIndex('chat_conversations', ['status', 'last_message_at'], {
        name: 'chat_conversations_status_activity_idx',
    });
    await queryInterface.addIndex('chat_conversations', ['assigned_to', 'status'], {
        name: 'chat_conversations_assignee_status_idx',
    });

    await queryInterface.createTable('chat_messages', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        conversation_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'chat_conversations', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'CASCADE',
        },
        sender_type: { type: DataTypes.ENUM('VISITOR', 'STAFF'), allowNull: false },
        sender_id: { type: DataTypes.UUID, allowNull: true },
        message: { type: DataTypes.TEXT, allowNull: false },
        read_at: { type: DataTypes.DATE, allowNull: true },
        created_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('chat_messages', ['conversation_id', 'created_at'], {
        name: 'chat_messages_conversation_created_idx',
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('chat_messages');
    await queryInterface.dropTable('chat_conversations');
    await queryInterface.dropTable('audit_logs');
    await queryInterface.dropTable('system_settings');
    await queryInterface.dropTable('notifications');
}
