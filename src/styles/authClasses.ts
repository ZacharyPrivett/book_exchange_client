// Shared class strings for the login and signup pages.

export const authCard =
  'rounded-[16px] border border-solid border-[#ededed] bg-white p-10 shadow-[0_10px_40px_rgba(0,0,0,0.06)] max-[480px]:rounded-[12px] max-[480px]:p-[1.75rem_1.25rem]';

export const authTitle = 'm-0 mb-[0.35rem] text-[1.75rem] font-bold text-[#1a1a1a]';

export const authSubtitle = 'm-0 mb-[1.75rem] text-[0.95rem] text-[#777]';

export const authOauthGroup = 'mb-6 flex flex-col gap-3';

export const authOauthBtn =
  'flex w-full cursor-pointer items-center justify-center gap-[0.6rem] rounded-[10px] border border-solid border-[#e0e0e0] bg-white p-[0.7rem] text-[0.95rem] font-medium text-[#333] transition-all duration-200 enabled:hover:border-[#bbb] enabled:hover:bg-[#f9f9f9] disabled:cursor-not-allowed disabled:opacity-60';

export const authDivider =
  "relative mb-6 text-center before:absolute before:left-0 before:top-1/2 before:h-px before:w-[42%] before:bg-[#e5e5e5] before:content-[''] after:absolute after:right-0 after:top-1/2 after:h-px after:w-[42%] after:bg-[#e5e5e5] after:content-['']";

export const authDividerText =
  'bg-white px-[0.85rem] text-[0.8rem] tracking-[0.05em] text-[#999]';

export const authForm = 'flex flex-col gap-[1.1rem]';

export const authFieldGrid = 'grid grid-cols-2 gap-[1.1rem] max-[480px]:grid-cols-1';

export const authField = 'flex flex-col gap-[0.4rem]';

export const authFieldRow = 'flex items-center justify-between';

export const authLabel = 'text-[0.875rem] font-semibold text-[#444]';

const authInputBase =
  'box-border w-full rounded-[10px] border-[1.5px] border-solid bg-white p-[0.7rem_0.85rem] text-[0.95rem] text-[#333] [font-family:inherit] transition-[border-color_0.2s,box-shadow_0.2s] focus:shadow-[0_0_0_3px_rgba(106,51,145,0.12)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f5f5f5]';

export const authInput = `${authInputBase} border-[#e2e2e2] focus:border-qc-accent`;

// Error border wins over the focus border colour, as in the original stylesheet.
export const authInputError = `${authInputBase} border-[#e0576d]`;

export const authHint = 'text-[0.8rem] text-[#999]';

export const authFieldError = 'text-[0.8rem] text-[#e0576d]';

export const authInlineLink = 'text-[0.85rem] font-medium text-qc-accent no-underline hover:underline';

export const authCheckbox =
  'flex cursor-pointer items-center gap-2 text-[0.9rem] text-[#555] [&_input]:cursor-pointer';

export const authError =
  'mb-5 border-0 border-l-4 border-solid border-l-[#e0576d] bg-[#fdeef0] px-[0.9rem] py-3 text-[0.9rem] text-[#c0304a] rounded-[10px]';

export const authSuccess =
  'mb-5 border-0 border-l-4 border-solid border-l-[#35a865] bg-[#e8f7ee] px-[0.9rem] py-3 text-[0.9rem] text-[#1f7a45] rounded-[10px]';

export const authSubmit =
  'mt-1 w-full cursor-pointer rounded-[10px] border-0 bg-qc-dusk p-[0.85rem] text-[1rem] font-semibold text-white transition-all duration-200 enabled:hover:-translate-y-px enabled:hover:shadow-[0_8px_20px_var(--qc-accent-shadow)] disabled:cursor-not-allowed disabled:opacity-60';

export const authSwitch =
  'mt-6 mb-0 text-center text-[0.9rem] text-[#666] [&_a]:font-semibold [&_a]:text-qc-accent [&_a]:no-underline [&_a:hover]:underline';
