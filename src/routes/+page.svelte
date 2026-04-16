<script>
	import CreateUserForm from './create-user-form.svelte';

	function handleSuccess() {
		// Success - the layout will handle showing the message
	}
</script>

<CreateUserForm createSuccessful={handleSuccess} />
