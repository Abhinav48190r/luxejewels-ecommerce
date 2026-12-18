// "Shop" mega menu: live categories, occasions, metals and collections (only ones with
// products in them). Opens on hover or click, works with the keyboard, Esc closes it.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ArrowRight } from "lucide-react";
import { loadMenu, occasionHref, type MenuData } from "../../lib/storefront";
import RateChip from "./RateChip";

const EMPTY: MenuData = { categories: [], occasions: [], metals: [], collections: [] };
const CLOSE_DELAY = 150;

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-3">{title}</p>
      <ul className="space-y-1">{children}</ul>
    </div>
  );
}

function Item({ to, label, count }: { to: string; label: string; count?: number }) {
  return (
    <li>
      <Link to={to} className="group flex items-baseline justify-between gap-3 py-1.5 text-sm text-obsidian-200 hover:text-gold-400 transition-colors">
        <span>{label}</span>
        {count != null && <span className="text-xs text-obsidian-500 tabular-nums group-hover:text-gold-400/70">{count}</span>}
      </Link>
    </li>
  );
}

export default function MegaMenu({ active = false }: { active?: boolean }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuData>(EMPTY);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // the pointer opened it on its way to the button, so the click that follows keeps it open
  const openedByHover = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    let alive = true;
    loadMenu().then((m) => {
      if (alive) setMenu(m);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    if (!open) openedByHover.current = true;
    setOpen(true);
  };
  const toggle = () => {
    if (openedByHover.current) {
      openedByHover.current = false;
      setOpen(true);
      return;
    }
    setOpen((o) => !o);
  };
  const hideSoon = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      openedByHover.current = false;
      setOpen(false);
    }, CLOSE_DELAY);
  };

  return (
    <div
      ref={wrap}
      onMouseEnter={show}
      onMouseLeave={hideSoon}
      onBlur={(e) => {
        // tabbing out of the menu closes it
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={`group relative inline-flex items-center gap-1 py-3 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap transition-colors ${active || open ? "text-gold-500" : "text-obsidian-100 hover:text-gold-400"}`}
      >
        Shop
        <ChevronDown size={12} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        <span className={`absolute bottom-2 left-0 h-px bg-gold-500 transition-all duration-500 ${active || open ? "w-full" : "w-0 group-hover:w-full"}`} />
      </button>

      {/* `hidden` instead of unmounting, so the links are in the page for crawlers */}
      <div
        id={panelId}
        hidden={!open}
        className="absolute left-0 right-0 top-full glass-panel !rounded-none border-x-0 shadow-2xl animate-fade-in"
        // following a link inside closes the menu
        onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}
      >
        <div className="container-lux py-8 grid grid-cols-4 gap-10">
          <Column title="Categories">
            {menu.categories.map((c) => (
              <Item key={c.value} to={`/products?category=${encodeURIComponent(c.value)}`} label={c.label || c.value} count={c.count} />
            ))}
          </Column>
          <Column title="Shop by occasion">
            {menu.occasions.map((o) => (
              <Item key={o.value} to={occasionHref(o.value)} label={o.label || o.value} count={o.count} />
            ))}
          </Column>
          <div className="space-y-8">
            <Column title="Shop by metal">
              {menu.metals.map((m) => (
                <Item key={m.value} to={`/products?metal=${encodeURIComponent(m.value)}`} label={m.label || m.value} count={m.count} />
              ))}
            </Column>
            <Column title="Collections">
              {menu.collections.map((c) => (
                <Item key={c.slug} to={`/collections/${encodeURIComponent(c.slug)}`} label={c.name} />
              ))}
              <Item to="/kits" label="Bridal & jewellery sets" />
            </Column>
          </div>
          <div className="flex flex-col justify-between gap-6 border-l border-white/5 pl-10">
            <div>
              <p className="font-serif text-2xl text-obsidian-50 leading-snug mb-3">Priced at today's gold rate</p>
              <p className="text-sm text-obsidian-400 leading-relaxed mb-4">Every price follows the live metal rate, with the full break-up of metal, stones, making and GST.</p>
              <RateChip className="text-sm text-obsidian-200" />
            </div>
            <Link to="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-gold-500 hover:text-gold-400">
              View all jewellery <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
