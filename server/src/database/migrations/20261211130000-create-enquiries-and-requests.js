import { DataTypes } from 'sequelize';
import { ENQUIRY_CATEGORIES, REQUEST_STATUSES, REQUEST_TYPES } from '../../constants/requests.js';

const timestamps = {
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
    },
};

function uuidPrimaryKey() {
    return {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
    };
}

export async function up(queryInterface) {
    await queryInterface.createTable('enquiries', {
        id: uuidPrimaryKey(),
        customer_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'customers', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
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
        assigned_to: {
            type: DataTypes.UUID,
            allowNull: true,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL',
        },
        follow_up_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        ...timestamps,
    });
    await queryInterface.addIndex('enquiries', ['status', 'created_at'], {
        name: 'enquiries_status_created_idx',
    });
    await queryInterface.addIndex('enquiries', ['category'], {
        name: 'enquiries_category_idx',
    });

    await queryInterface.createTable('enquiry_notes', {
        id: uuidPrimaryKey(),
        enquiry_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'enquiries', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'CASCADE',
        },
        author_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        ...timestamps,
    });

    await queryInterface.createTable('service_requests', {
        id: uuidPrimaryKey(),
        customer_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'customers', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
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
        assigned_to: {
            type: DataTypes.UUID,
            allowNull: true,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL',
        },
        external_reference: {
            type: DataTypes.STRING(120),
            allowNull: true,
        },
        follow_up_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        confirmed_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        ...timestamps,
    });
    await queryInterface.addIndex('service_requests', ['type', 'status', 'created_at'], {
        name: 'service_requests_type_status_created_idx',
    });
    await queryInterface.addIndex('service_requests', ['customer_id'], {
        name: 'service_requests_customer_idx',
    });
    await queryInterface.addIndex('service_requests', ['assigned_to'], {
        name: 'service_requests_assignee_idx',
    });

    await queryInterface.createTable('service_request_status_history', {
        id: uuidPrimaryKey(),
        service_request_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'service_requests', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'CASCADE',
        },
        changed_by: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        previous_status: {
            type: DataTypes.ENUM(...REQUEST_STATUSES),
            allowNull: true,
        },
        new_status: {
            type: DataTypes.ENUM(...REQUEST_STATUSES),
            allowNull: false,
        },
        note: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
    });
    await queryInterface.addIndex('service_request_status_history', ['service_request_id', 'created_at'], {
        name: 'request_status_history_request_created_idx',
    });

    await queryInterface.createTable('service_request_notes', {
        id: uuidPrimaryKey(),
        service_request_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'service_requests', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'CASCADE',
        },
        author_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        ...timestamps,
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('service_request_notes');
    await queryInterface.dropTable('service_request_status_history');
    await queryInterface.dropTable('service_requests');
    await queryInterface.dropTable('enquiry_notes');
    await queryInterface.dropTable('enquiries');
}
