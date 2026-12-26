export const getErrorMessage = (error) => {
    if (error.code === "ECONNABORTED") {
        return "Server response timed out. Please try again.";
    }

    if (!error.response) {
        return "Unable to connect to the server.";
    }

    return (
        error.response.data?.message ||
        "Something went wrong. Please try again."
    );
};