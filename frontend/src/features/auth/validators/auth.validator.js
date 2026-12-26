const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateLogin = (values) => {
    const errors = {};

    const email = values.email.trim();

    if (!email) {
        errors.email = "Email is required.";
    } else if (
        !EMAIL_PATTERN.test(email) ||
        email.length > 254
    ) {
        errors.email = "Enter a valid email address.";
    }

    if (!values.password) {
        errors.password = "Password is required.";
    }

    return errors;
};

export const validateSignup = (values) => {
    const errors = validateLogin(values);

    const name = values.name.trim();

    if (name.length < 2 || name.length > 100) {
        errors.name =
            "Name must contain 2 to 100 characters.";
    }

    if (values.password.length < 8) {
        errors.password =
            "Password must contain at least 8 characters.";
    } else if (
        new TextEncoder().encode(values.password).length > 72
    ) {
        errors.password =
            "Password must not exceed 72 bytes.";
    }

    if (values.confirmPassword !== values.password) {
        errors.confirmPassword =
            "Passwords do not match.";
    }

    return errors;
};