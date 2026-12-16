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
    await queryInterface.createTable('hotels', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        name: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        country: { type: DataTypes.STRING(120), allowNull: false },
        city: { type: DataTypes.STRING(120), allowNull: false },
        address: { type: DataTypes.STRING(500), allowNull: true },
        facilities: { type: DataTypes.JSON, allowNull: false },
        room_types: { type: DataTypes.JSON, allowNull: false },
        image_urls: { type: DataTypes.JSON, allowNull: false },
        price_from_kobo: { type: DataTypes.INTEGER, allowNull: true },
        currency: { type: DataTypes.ENUM('NGN', 'USD', 'GBP', 'EUR'), allowNull: false, defaultValue: 'NGN' },
        contact_phone: { type: DataTypes.STRING(32), allowNull: true },
        contact_email: { type: DataTypes.STRING(254), allowNull: true },
        ...commonColumns(),
    });
    await queryInterface.addIndex('hotels', ['country', 'city', 'is_published', 'is_active'], {
        name: 'hotels_location_public_idx',
    });

    await queryInterface.createTable('lounges', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        name: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        airport_code: { type: DataTypes.STRING(8), allowNull: false },
        airport_name: { type: DataTypes.STRING(180), allowNull: true },
        terminal: { type: DataTypes.STRING(80), allowNull: true },
        city: { type: DataTypes.STRING(120), allowNull: false },
        country: { type: DataTypes.STRING(120), allowNull: false },
        facilities: { type: DataTypes.JSON, allowNull: false },
        services: { type: DataTypes.JSON, allowNull: false },
        operating_hours: { type: DataTypes.JSON, allowNull: false },
        image_urls: { type: DataTypes.JSON, allowNull: false },
        price_from_kobo: { type: DataTypes.INTEGER, allowNull: true },
        currency: { type: DataTypes.ENUM('NGN', 'USD', 'GBP', 'EUR'), allowNull: false, defaultValue: 'NGN' },
        contact_phone: { type: DataTypes.STRING(32), allowNull: true },
        contact_email: { type: DataTypes.STRING(254), allowNull: true },
        ...commonColumns(),
    });
    await queryInterface.addIndex('lounges', ['airport_code', 'is_published', 'is_active'], {
        name: 'lounges_airport_public_idx',
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('lounges');
    await queryInterface.dropTable('hotels');
}
