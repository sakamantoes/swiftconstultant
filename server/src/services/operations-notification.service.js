import { User } from '../models/auth.models.js';
import { Notification } from '../models/operations.models.js';

export async function findServiceSpecialist(specialty) {
    const staff = await User.findAll({ where: { isActive: true }, attributes: ['id', 'specialties'] });
    return staff.find((person) => Array.isArray(person.specialties) && person.specialties.includes(specialty))
        || staff.find((person) => Array.isArray(person.specialties) && person.specialties.includes('ENQUIRY'))
        || null;
}

export async function notifyOperations({ type, title, message, resourceType, resourceId, specialty }) {
    try {
        const staff = await User.findAll({
            where: { isActive: true },
            attributes: ['id', 'role', 'specialties'],
        });
        const recipients = staff.filter((person) => (
            ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(person.role)
            || (specialty && Array.isArray(person.specialties) && (
                person.specialties.includes(specialty)
                || (specialty !== 'ENQUIRY' && person.specialties.includes('ENQUIRY'))
            ))
        ));
        if (recipients.length) {
            await Notification.bulkCreate(recipients.map(({ id }) => ({
                userId: id, type, title, message, resourceType, resourceId,
            })));
        }
    } catch (error) {
        console.error('Operations notification could not be created:', error?.name || 'UnknownError');
    }
}
