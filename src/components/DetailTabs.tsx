const tabBase =
  'cursor-pointer whitespace-nowrap border-0 border-b-[3px] border-solid bg-transparent px-[1.2rem] py-[0.6rem] -mb-[2px] font-semibold [font-family:inherit] [font-size:inherit] [line-height:inherit] max-md:px-2 max-md:[font-size:0.9rem]';
const tabIdle = `${tabBase} border-b-transparent text-[#666] hover:text-qc-accent`;
const tabActive = `${tabBase} border-b-qc-accent text-qc-accent`;

interface DetailTabsProps<T extends string> {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
  label: string;
}

/** Tab strip for the book and listing pages. The caller renders the panel with id `panel-<id>`. */
export const DetailTabs = <T extends string>({ tabs, active, onChange, label }: DetailTabsProps<T>) => (
  <div className="mb-5 flex gap-1 border-0 border-b-2 border-solid border-[#e0e0e0]" role="tablist" aria-label={label}>
    {tabs.map(({ id, label: tabLabel }) => (
      <button
        key={id}
        type="button"
        role="tab"
        id={`tab-${id}`}
        aria-selected={active === id}
        aria-controls={`panel-${id}`}
        className={active === id ? tabActive : tabIdle}
        onClick={() => onChange(id)}
      >
        {tabLabel}
      </button>
    ))}
  </div>
);
