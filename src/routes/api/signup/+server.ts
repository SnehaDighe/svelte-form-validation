import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Mock API endpoint for user signup.
 * In production, this would connect to your backend.
 * 
 * For testing, responses are mocked via Playwright's page.route()
 */
export const POST: RequestHandler = async ({ request }) => {
	const authHeader = request.headers.get('authorization');

	// Validate token
	if (!authHeader?.startsWith('Bearer ')) {
		throw error(401, 'Authorization header missing or invalid');
	}

	const token = authHeader.slice(7);

	try {
		const data = await request.json();
		const { username, password } = data;

		// Validate input
		if (!username || !password) {
			throw error(400, 'Username and password required');
		}

		// Mock validation: demonstrate "not allowed" error for specific passwords
		if (password === 'password123' || password === 'qwerty1234') {
			return new Response(
				JSON.stringify({ errors: ['not_allowed'] }),
				{ status: 422, headers: { 'Content-Type': 'application/json' } }
			);
		}

		// Success response
		return new Response(
			JSON.stringify({ success: true, message: 'User created successfully' }),
			{ status: 200, headers: { 'Content-Type': 'application/json' } }
		);
	} catch (err) {
		console.error('API Error:', err);
		throw error(500, 'Internal server error');
	}
};
