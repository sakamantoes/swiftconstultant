import { DataTypes } from 'sequelize';

const commonColumns = () => ({
    is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    published_at: { type: DataTypes.DATE, allowNull: true },
    archived_at: { type: DataTypes.DATE, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
});

export async function up(queryInterface) {
    await queryInterface.createTable('destinations', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        name: { type: DataTypes.STRING(160), allowNull: false },
        slug: { type: DataTypes.STRING(180), allowNull: false, unique: true },
        country_code: { type: DataTypes.STRING(2), allowNull: true },
        flag_url: { type: DataTypes.STRING(2048), allowNull: true },
        image_url: { type: DataTypes.STRING(2048), allowNull: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        popular_cities: { type: DataTypes.JSON, allowNull: false },
        attractions: { type: DataTypes.JSON, allowNull: false },
        visa_information: { type: DataTypes.TEXT, allowNull: true },
        travel_requirements: { type: DataTypes.JSON, allowNull: false },
        study_information: { type: DataTypes.TEXT, allowNull: true },
        work_information: { type: DataTypes.TEXT, allowNull: true },
        travel_advisory: { type: DataTypes.TEXT, allowNull: true },
        estimated_costs: { type: DataTypes.JSON, allowNull: false },
        ...commonColumns(),
    });
    await queryInterface.addIndex('destinations', ['is_published', 'is_active', 'is_featured'], {
        name: 'destinations_public_featured_idx',
    });

    await queryInterface.createTable('opportunities', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        type: {
            type: DataTypes.ENUM('SCHOLARSHIP', 'JOB', 'STUDY', 'WORK', 'INTERNSHIP', 'TRAINING', 'TRAVEL', 'OTHER'),
            allowNull: false,
        },
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        country: { type: DataTypes.STRING(120), allowNull: true },
        organisation: { type: DataTypes.STRING(180), allowNull: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        eligibility: { type: DataTypes.TEXT, allowNull: true },
        qualifications: { type: DataTypes.TEXT, allowNull: true },
        required_documents: { type: DataTypes.JSON, allowNull: false },
        deadline: { type: DataTypes.DATE, allowNull: true },
        application_instructions: { type: DataTypes.TEXT, allowNull: true },
        external_url: { type: DataTypes.STRING(2048), allowNull: true },
        ...commonColumns(),
    });
    await queryInterface.addIndex('opportunities', ['type', 'is_published', 'is_active'], {
        name: 'opportunities_type_public_idx',
    });
    await queryInterface.addIndex('opportunities', ['deadline'], {
        name: 'opportunities_deadline_idx',
    });

    await queryInterface.createTable('promotions', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        offer_details: { type: DataTypes.STRING(500), allowNull: true },
        terms_and_conditions: { type: DataTypes.TEXT, allowNull: true },
        starts_at: { type: DataTypes.DATE, allowNull: false },
        ends_at: { type: DataTypes.DATE, allowNull: true },
        banner_url: { type: DataTypes.STRING(2048), allowNull: true },
        ...commonColumns(),
    });
    await queryInterface.addIndex('promotions', ['is_published', 'is_active', 'starts_at', 'ends_at'], {
        name: 'promotions_public_period_idx',
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('promotions');
    await queryInterface.dropTable('opportunities');
    await queryInterface.dropTable('destinations');
}
