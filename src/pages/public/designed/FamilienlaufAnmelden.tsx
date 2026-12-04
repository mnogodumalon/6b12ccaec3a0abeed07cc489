// Generated from the plan — the page „familienlauf-anmelden“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useFamilienlaufAnmeldenPage } from '@/lib/journey/pages/FamilienlaufAnmelden';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function FamilienlaufAnmelden() {
  return <DesignedPage slug="familienlauf-anmelden" blocks={PAGE_BLOCKS['familienlauf-anmelden']} page={useFamilienlaufAnmeldenPage()} draw={DRAW} />;
}
