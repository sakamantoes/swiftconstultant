import { UniqueConstraintError } from 'sequelize';
import { Customer } from '../models/customers.models.js';
import { customerCreateSchema } from '../validators/customer.schemas.js';

export async function findOrCreateCustomer(input) {
    const details = customerCreateSchema.parse(input);
    const email = details.email;
    const existingCustomer = await Customer.findOne({ where: { email } });

    if (existingCustomer) {
        return { customer: existingCustomer, created: false };
    }

    try {
        const customer = await Customer.create(details);
        return { customer, created: true };
    } catch (error) {
        if (!(error instanceof UniqueConstraintError)) {
            throw error;
        }

        const customer = await Customer.findOne({ where: { email } });
        if (!customer) {
            throw error;
        }

        return { customer, created: false };
    }
}
