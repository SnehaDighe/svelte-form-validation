<script lang="ts">
	import '../lib/assets/index.css';
	let successMessage = $state('');

	function handleCreateSuccessful() {
		successMessage = 'User was successfully created!';
		setTimeout(() => {
			successMessage = '';
		}, 5000);
	}
</script>

<div class="page-container">
	<header>
		<h1>User Registration</h1>
		<p>Create your account with a secure password</p>
	</header>

	<main>
		{#if successMessage}
			<div class="success-message" role="status">
				{successMessage}
			</div>
		{/if}
		<slot />
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		padding: 0;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu,
			Cantarell, 'Helvetica Neue', sans-serif;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.page-container {
		width: 100%;
		max-width: 600px;
		padding: 20px;
	}

	header {
		text-align: center;
		margin-bottom: 32px;
		color: white;
	}

	header h1 {
		margin: 0;
		font-size: 32px;
		margin-bottom: 8px;
	}

	header p {
		margin: 0;
		font-size: 16px;
		opacity: 0.9;
	}

	main {
		position: relative;
	}

	.success-message {
		position: fixed;
		top: 20px;
		left: 50%;
		transform: translateX(-50%);
		background-color: #4caf50;
		color: white;
		padding: 16px 24px;
		border-radius: 4px;
		box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
		z-index: 1000;
		animation: slideDown 0.3s ease-out;
	}

	@keyframes slideDown {
		from {
			transform: translateX(-50%) translateY(-20px);
			opacity: 0;
		}
		to {
			transform: translateX(-50%) translateY(0);
			opacity: 1;
		}
	}
</style>
