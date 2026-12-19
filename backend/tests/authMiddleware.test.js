import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const invokeProtect = async (t, user) => {
    t.mock.method(jwt, 'verify', () => ({ id: 'user-id' }));
    t.mock.method(User, 'findById', () => ({
        select: async () => user,
    }));

    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };
    let nextCalled = false;

    await protect(
        { headers: { authorization: 'Bearer token' }, cookies: undefined },
        response,
        () => {
            nextCalled = true;
        }
    );

    return { response, nextCalled };
};

test('protect rejects users whose account status is inactive', async (t) => {
    const user = {
        status: 'inactive',
        isActive: User.schema.methods.isActive,
    };

    const { response, nextCalled } = await invokeProtect(t, user);

    assert.equal(response.statusCode, 401);
    assert.equal(response.body.message, 'User account is deactivated');
    assert.equal(nextCalled, false);
});

test('protect rejects active users with a current suspension', async (t) => {
    const user = {
        status: 'active',
        suspendedUntil: new Date(Date.now() + 60_000),
        isActive: User.schema.methods.isActive,
    };

    const { response, nextCalled } = await invokeProtect(t, user);

    assert.equal(response.statusCode, 401);
    assert.equal(response.body.message, 'User account is deactivated');
    assert.equal(nextCalled, false);
});

test('protect allows active users without a current suspension', async (t) => {
    const user = {
        status: 'active',
        isActive: User.schema.methods.isActive,
    };

    const { response, nextCalled } = await invokeProtect(t, user);

    assert.equal(response.statusCode, null);
    assert.equal(nextCalled, true);
});