export const smartDecimal = (value: number, decimals = 2): number => {
	// Check if integer
	if (Number.isInteger(value)) {
		return value;
	}

	// Check if it has few enough decimal places. In exponential notation
	// (e.g. `0.00000015` → `"1.5e-7"`), the text does not show the number of
	// decimal places, so fall through to rounding.
	const text = value.toString();
	const decimalPart = text.includes('e') ? undefined : text.split('.')[1];
	if (decimalPart !== undefined && decimalPart.length <= decimals) {
		return value;
	}

	return Number(value.toFixed(decimals));
};
