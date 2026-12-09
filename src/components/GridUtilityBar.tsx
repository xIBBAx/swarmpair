import {
  ArrowDownWideNarrow,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react';
import type { GridSortOption } from '../types/swarmpair';
import { HARNESS_OPTIONS } from '../data/models';
import { ToolLogo } from './ToolLogo';

interface GridUtilityBarProps {
  selectedHarness: string;
  sortBy: GridSortOption;
  onChangeHarness: (harness: string) => void;
  onChangeSort: (sort: GridSortOption) => void;
}

export function GridUtilityBar({
  selectedHarness,
  sortBy,
  onChangeHarness,
  onChangeSort,
}: GridUtilityBarProps) {
  return (
    <div className="filter-bar">
      <label className="filter-control">
        {selectedHarness === 'All' ? (
          <SlidersHorizontal size={14} />
        ) : (
          <ToolLogo tool={selectedHarness} size={14} />
        )}
        <select
          aria-label="Filter by AI tool"
          value={selectedHarness}
          onChange={(e) => onChangeHarness(e.target.value)}
        >
          <option value="All">All tools</option>
          {HARNESS_OPTIONS.map((tool) => (
            <option key={tool}>{tool}</option>
          ))}
        </select>
        <ChevronDown size={12} />
      </label>
      <label className="filter-control">
        <ArrowDownWideNarrow size={14} />
        <select
          aria-label="Sort helpers by"
          value={sortBy}
          onChange={(e) => onChangeSort(e.target.value as GridSortOption)}
        >
          <option value="cost">Lowest cost</option>
          <option value="speed">Token speed</option>
          <option value="votes">Saved first</option>
        </select>
        <ChevronDown size={12} />
      </label>
    </div>
  );
}
