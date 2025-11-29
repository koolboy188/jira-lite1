import { useState } from "react";
import { ZodError, ZodSchema } from "zod";
import { validateAndSanitize } from "@/lib/validations";

export function useValidation<T>(schema: ZodSchema<T>) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (data: unknown): data is T => {
    const result = validateAndSanitize(schema, data);
    
    if (result.success) {
      setErrors({});
      return true;
    }

    // Format errors
    const formattedErrors: Record<string, string> = {};
    result.errors.errors.forEach((error) => {
      const path = error.path.join(".");
      formattedErrors[path] = error.message;
    });
    
    setErrors(formattedErrors);
    return false;
  };

  const clearErrors = () => {
    setErrors({});
  };

  const getError = (field: string): string | undefined => {
    return errors[field];
  };

  return {
    validate,
    errors,
    getError,
    clearErrors,
  };
}

