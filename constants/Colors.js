export const colours = {
    // Primary Colors - Professional Blue and Golden Yellow
    primary: '#0066CC',        // Professional bright blue
    primaryLight: '#3399FF',   // Lighter blue for gradients
    primaryDark: '#004C99',    // Darker blue for emphasis
    
    accent: '#FFB800',         // Golden yellow accent
    accentLight: '#FFD54F',    // Lighter yellow
    accentDark: '#E6A600',     // Darker yellow for hover states
    
    success: '#28a745',        // Green for success states
    warning: '#FFB800',        // Yellow for warnings (matching accent)
    error: '#dc3545',          // Red for errors
    info: '#17a2b8',           // Teal for info

    // Light Theme (Primary - Bright and Easy on Eyes)
    light: {
        text: '#1A365D',           // Dark blue text for readability
        textSecondary: '#4A6FA5',  // Muted blue for secondary text
        textMuted: '#64748B',      // Gray-blue for muted text
        title: '#0D2137',          // Very dark blue for titles
        background: '#FFFFFF',      // Pure white background
        backgroundSecondary: '#F0F7FF', // Very light blue tint
        backgroundTertiary: '#E8F4FD', // Slightly more blue tint
        navBackground: '#FFFFFF',   // White nav
        cardBackground: '#FFFFFF',  // White cards
        borderColor: '#D4E5F7',    // Light blue border
        iconColour: '#4A6FA5',     // Blue-gray icons
        iconColourFocused: '#0066CC', // Primary blue when focused
        uiBackground: '#F5FAFF',   // Very light blue UI elements
        inputBackground: '#FAFCFF', // Almost white with blue tint
        shadowColor: '#0066CC',    // Blue shadow
    },

    // Dark Theme (Secondary - if needed)
    dark: {
        text: '#E2E8F0',
        textSecondary: '#94A3B8',
        textMuted: '#64748B',
        title: '#FFFFFF',
        background: '#0D1B2A',
        backgroundSecondary: '#1B2838',
        backgroundTertiary: '#243B53',
        navBackground: '#0D1B2A',
        cardBackground: '#1B2838',
        borderColor: '#2D4A6F',
        iconColour: '#94A3B8',
        iconColourFocused: '#3399FF',
        uiBackground: '#243B53',
        inputBackground: '#1B2838',
        shadowColor: '#000000',
    },

    // Gradient configurations for LinearGradient
    gradients: {
        primary: ['#0066CC', '#0099FF'],        // Blue gradient
        primaryReverse: ['#0099FF', '#0066CC'], // Reverse blue
        accent: ['#FFB800', '#FFD54F'],         // Yellow gradient
        header: ['#0066CC', '#3399FF'],         // Header gradient
        button: ['#0066CC', '#0088EE'],         // Button gradient
        card: ['#F5FAFF', '#FFFFFF'],           // Card gradient
        success: ['#28a745', '#34ce57'],        // Green gradient
    }
}
