// Shared Tailwind class strings for the book pages (Book, BookListings, BookReviews).
const btnBase =
  'inline-block cursor-pointer whitespace-nowrap rounded-[8px] px-[1.1rem] py-[0.55rem] text-center font-semibold no-underline [font-family:inherit] [font-size:inherit] [line-height:inherit] disabled:cursor-not-allowed disabled:opacity-60';

export const bookError = 'text-[#b42318]';
export const bookEmpty = 'text-[#666]';
export const bookField = 'flex flex-col gap-[0.35rem] text-[0.9rem] font-semibold text-[#444]';
export const bookFieldControl =
  'box-border rounded-[8px] border-2 border-solid border-[#e0e0e0] px-[0.65rem] py-[0.55rem] [font-family:inherit] [font-size:inherit] [line-height:inherit] font-normal transition-[border-color_0.3s] focus:border-qc-accent focus:outline-none';
export const bookTextarea = `${bookFieldControl} resize-y`;
export const bookForm = 'my-4 flex flex-col gap-4';
export const bookFormActions = 'mt-3 flex gap-3';
export const bookStackList = 'mx-0 mt-0 mb-4 flex list-none flex-col gap-3 p-0';
export const bookMeta = 'mx-0 mt-1 mb-0 text-[0.85rem] text-[#777]';
export const bookNotes = 'mx-0 mt-2 mb-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-[#555]';
export const bookYouBadge = 'ml-2 rounded-full bg-qc-accent px-2 py-[0.1rem] text-[0.75rem] font-semibold text-white';

// Shared by the book and listing page heroes, which sit on the dark skyline background.
export const heroGenreTag =
  'rounded-full border border-solid border-qc-gold/70 bg-qc-gold/20 px-3 py-[0.15rem] text-[0.85rem] font-bold text-[#ffd27a]';
export const heroError = 'm-0 inline-block rounded-[8px] bg-white px-3 py-1 text-[0.9rem] text-[#b42318]';
export const heroPrimary =
  'inline-block cursor-pointer whitespace-nowrap rounded-[8px] border-0 bg-qc-gold px-[1.1rem] py-[0.55rem] font-semibold text-qc-navy [font-family:inherit] [font-size:inherit] [transition:translate_0.2s] enabled:hover:-translate-y-[2px] enabled:hover:bg-[#ffbb57] disabled:cursor-not-allowed disabled:opacity-60';
export const heroSecondary =
  'inline-block cursor-pointer whitespace-nowrap rounded-[8px] border-[1.5px] border-solid border-white/60 bg-white/15 px-[1.1rem] py-[0.5rem] font-semibold text-white no-underline [font-family:inherit] [font-size:inherit] [transition:translate_0.2s] enabled:hover:-translate-y-[2px] enabled:hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60';
export const factTerm = 'text-[0.8rem] tracking-[0.7px] text-[#777] uppercase';
export const factValue = 'mx-0 mt-1 mb-0 font-semibold text-[#333] [overflow-wrap:anywhere]';
export const btnPrimary = `${btnBase} border-0 bg-transparent bg-qc-dusk text-white [transition:translate_0.2s,box-shadow_0.2s] enabled:hover:-translate-y-[2px] enabled:hover:shadow-[0_4px_12px_var(--qc-accent-shadow)]`;
export const btnSecondary = `${btnBase} border-2 border-solid border-[#e0e0e0] bg-white text-[#555] enabled:hover:border-[#c0c0c0]`;
