import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.addColumn('users', 'specialties', {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
    });
    await queryInterface.addColumn('service_requests', 'is_paid', {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    });
    await queryInterface.addColumn('chat_conversations', 'customer_id', {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
    });
    await queryInterface.addColumn('chat_conversations', 'enquiry_id', {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'enquiries', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
    });
}

export async function down(queryInterface) {
    await queryInterface.removeColumn('service_requests', 'is_paid');
    await queryInterface.removeColumn('chat_conversations', 'enquiry_id');
    await queryInterface.removeColumn('chat_conversations', 'customer_id');
    await queryInterface.removeColumn('users', 'specialties');
}
