/** Shared spacing and sizing for text inputs across auth and forms. */
export const formLayout = {
  screenPaddingH: 24,
  screenPaddingV: 40,
  sectionGap: 24,
  fieldGap: 16,
  buttonMarginTop: 8,
  linkPaddingV: 10,
} as const;

export const formInput = {
  borderRadius: 14,
  paddingHorizontal: 16,
  paddingVertical: 14,
  fontSize: 16,
  fontWeight: '600' as const,
  borderWidth: 1.5,
  borderWidthFocused: 2,
};
