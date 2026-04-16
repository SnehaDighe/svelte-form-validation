<script lang="ts">
	import { page } from '$app/stores';

	interface Props {
		createSuccessful: () => void;
	}

	let { createSuccessful }: Props = $props();

	let username = $state('');
	let password = $state('');
	let isSubmitting = $state(false);
	let apiErrorMessage = $state('');
	let validationErrors = $state<string[]>([]);

	// Password validation criteria
	const passwordCriteria = [
		{
			id: 'min-length',
			message: 'Password must be at least 10 characters long',
			check: (pwd: string) => pwd.length >= 10,
		},
		{
			id: 'max-length',
			message: 'Password must be at most 24 characters long',
			check: (pwd: string) => pwd.length <= 24,
		},
		{
			id: 'no-spaces',
			message: 'Password cannot contain spaces',
			check: (pwd: string) => !/\s/.test(pwd),
		},
		{
			id: 'has-digit',
			message: 'Password must contain at least one number',
			check: (pwd: string) => /\d/.test(pwd),
		},
		{
			id: 'has-uppercase',
			message: 'Password must contain at least one uppercase letter',
			check: (pwd: string) => /[A-Z]/.test(pwd),
		},
		{
			id: 'has-lowercase',
			message: 'Password must contain at least one lowercase letter',
			check: (pwd: string) => /[a-z]/.test(pwd),
		},
	];

	// Get failed criteria to display
	function getFailedCriteria(): string[] {
		if (!password) return [];
		return passwordCriteria
			.filter((criterion) => !criterion.check(password))
			.map((criterion) => criterion.message);
	}

	// Check if password is valid
	function isPasswordValid(): boolean {
		return passwordCriteria.every((criterion) => criterion.check(password));
	}

	// Get token from URL or page params
	function getToken(): string | null {
		// Try to get from URL search params
		if (typeof window !== 'undefined') {
			const urlParams = new URLSearchParams(window.location.search);
			const tokenFromUrl = urlParams.get('token');
			if (tokenFromUrl) return tokenFromUrl;

			// Try to get from path parameter (JWT tokens contain dots)
			const pathMatch = window.location.pathname.match(/\/([a-zA-Z0-9_.\-]+)$/);
			if (pathMatch && pathMatch[1] && pathMatch[1] !== 'create-user-form') {
				return pathMatch[1];
			}
		}

		// Try to get from page store if available
		try {
			const route = $page.route?.id;
			if (route && route.includes('[token]')) {
				return $page.params?.token;
			}
		} catch (e) {
			// page store might not be available
		}

		return null;
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();

		// Clear previous API errors when form is resubmitted
		apiErrorMessage = '';
		validationErrors = [];

		// Check if username is provided
		if (!username.trim()) {
			validationErrors = ['Username is required'];
			return;
		}

		// Check if password is valid
		if (!isPasswordValid()) {
			validationErrors = getFailedCriteria();
			return;
		}

		const token = getToken();
		if (!token) {
			apiErrorMessage = 'Token not found. Please ensure you have a valid access token.';
			return;
		}

		isSubmitting = true;

		try {
			const response = await fetch('/api/signup', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({
					username: username.trim(),
					password,
				}),
			});

			if (response.status === 200) {
				// Success - call the callback
				createSuccessful();
				return;
			}

			// Handle 401 and 403
			if (response.status === 401 || response.status === 403) {
				apiErrorMessage = 'Not authenticated to access this resource.';
				isSubmitting = false;
				return;
			}

			// Handle 422 - validation errors
			if (response.status === 422) {
				try {
					const data = await response.json();
					if (data.errors && Array.isArray(data.errors)) {
						// Check if it's the password not allowed error
						if (data.errors.includes('not_allowed')) {
							apiErrorMessage =
								'Sorry, the entered password is not allowed, please try a different one.';
						} else {
							apiErrorMessage = 'Something went wrong, please try again.';
						}
					}
				} catch {
					apiErrorMessage = 'Something went wrong, please try again.';
				}
				isSubmitting = false;
				return;
			}

			// Handle 500 or other errors
			if (response.status >= 400) {
				apiErrorMessage = 'Something went wrong, please try again.';
				isSubmitting = false;
				return;
			}

			// Try to parse response
			try {
				const data = await response.json();
				if (data.success) {
					createSuccessful();
					return;
				}
			} catch {
				// Response might not be JSON
			}

			apiErrorMessage = 'Something went wrong, please try again.';
		} catch (error) {
			apiErrorMessage = 'Something went wrong, please try again.';
		} finally {
			isSubmitting = false;
		}
	}

	function handlePasswordInput() {
		passwordTouched = true;
		// Clear validation errors when user starts typing password
		if (validationErrors.length > 0) {
			validationErrors = getFailedCriteria();
		}
	}

	function handleUsernameInput() {
		usernameTouched = true;
		// Clear validation errors when user types
		if (validationErrors.includes('Username is required')) {
			validationErrors = validationErrors.filter((e) => e !== 'Username is required');
		}
	}

	const failedCriteria = $derived(getFailedCriteria());
	const isPasswordValidDerived = $derived(isPasswordValid());
	const hasValidationErrors = $derived(failedCriteria.length > 0);

	// aria-invalid: true when field has been interacted with and has an error,
	// false when interacted with and valid, undefined (absent) when untouched.
	let usernameTouched = $state(false);
	let passwordTouched = $state(false);

	const usernameAriaInvalid = $derived(
		!usernameTouched ? undefined :
		validationErrors.some((e) => e === 'Username is required') ? true : false
	);
	const passwordAriaInvalid = $derived(
		!passwordTouched ? undefined :
		failedCriteria.length > 0 ? true : false
	);
</script>

<div class="form-wrapper">
	<form class="form" on:submit={handleSubmit}>
		<div class="form-group">
			<label for="username">Username</label>
			<input
				id="username"
				type="text"
				bind:value={username}
				on:input={handleUsernameInput}
				aria-label="Username"
				aria-invalid={usernameAriaInvalid}
				disabled={isSubmitting}
			/>
		</div>

		<div class="form-group">
			<label for="password">Password</label>
			<input
				id="password"
				type="password"
				bind:value={password}
				on:input={handlePasswordInput}
				aria-label="Password"
				aria-invalid={passwordAriaInvalid}
				disabled={isSubmitting}
			/>
		</div>

		{#if failedCriteria.length > 0}
			<div class="validation-errors" role="alert">
				<ul>
					{#each failedCriteria as error}
						<li>{error}</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if apiErrorMessage}
			<div class="api-error" role="alert">
				{apiErrorMessage}
			</div>
		{/if}

		<button
			type="submit"
			class="submit-button"
			disabled={isSubmitting || !username.trim() || !isPasswordValidDerived}
		>
			{isSubmitting ? 'Creating User...' : 'Create User'}
		</button>
	</form>
</div>

<style>
	.form-wrapper {
		max-width: 500px;
		width: 80%;
		background-color: #efeef5;
		padding: 24px;
		margin: auto;
		border-radius: 8px;
	}

	.form {
		display: flex;
		gap: 8px;
		flex-direction: column;
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	label {
		font-weight: 700;
	}

	input {
		outline: none;
		padding: 8px 16px;
		height: 40px;
		font-size: 14px;
		background-color: #f8f7fa;
		border: 1px solid rgba(0, 0, 0, 0.12);
		border-radius: 4px;
	}

	input:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	input[aria-invalid="true"] {
		border-color: #d32f2f;
	}

	.validation-errors {
		margin-top: 4px;
		padding: 8px 12px;
		background-color: #ffebee;
		border-left: 3px solid #d32f2f;
		border-radius: 4px;
	}

	.validation-errors ul {
		margin: 0;
		padding-left: 20px;
		list-style-type: disc;
	}

	.validation-errors li {
		color: #d32f2f;
		font-size: 14px;
		margin: 4px 0;
	}

	.api-error {
		margin-top: 8px;
		padding: 12px;
		background-color: #ffebee;
		border-left: 3px solid #d32f2f;
		color: #d32f2f;
		border-radius: 4px;
		font-size: 14px;
	}

	.submit-button {
		outline: none;
		border-radius: 4px;
		border: 1px solid rgba(0, 0, 0, 0.12);
		background-color: #7135d2;
		color: white;
		font-size: 16px;
		font-weight: 500;
		height: 40px;
		padding: 0 8px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 8px;
		align-self: flex-end;
		cursor: pointer;
	}

	.submit-button:disabled {
		background-color: #ccc;
		cursor: not-allowed;
		opacity: 0.7;
	}
</style>
