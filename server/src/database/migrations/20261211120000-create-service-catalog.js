import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.createTable('service_categories', {
        id: {
            type: DataTypes.UUID,
            allowNull: false,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(120),
            allowNull: false,
        },
        slug: {
            type: DataTypes.STRING(140),
            allowNull: false,
            unique: true,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        sort_order: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
    });

    await queryInterface.createTable('services', {
        id: {
            type: DataTypes.UUID,
            allowNull: false,
            primaryKey: true,
        },
        category_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'service_categories',
                key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        name: {
            type: DataTypes.STRING(160),
            allowNull: false,
        },
        slug: {
            type: DataTypes.STRING(180),
            allowNull: false,
            unique: true,
        },
        short_description: {
            type: DataTypes.STRING(300),
            allowNull: true,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        benefits: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        requirements: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        eligibility: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        required_documents: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        process_steps: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        is_published: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        is_featured: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        sort_order: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        published_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        archived_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
    });

    await queryInterface.addIndex('services', ['category_id', 'is_published', 'is_active'], {
        name: 'services_category_public_status_idx',
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('services');
    await queryInterface.dropTable('service_categories');
}
