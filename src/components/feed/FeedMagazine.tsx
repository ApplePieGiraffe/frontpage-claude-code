import { Children } from "react";

interface FeedMagazineProps {
  children: React.ReactNode;
}

export default function FeedMagazine({ children }: FeedMagazineProps) {
  const childArray = Children.toArray(children);
  const [first, ...rest] = childArray;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {/* Featured / first item spans full width (2 columns) */}
      {first && (
        <div className="sm:col-span-2">
          {first}
        </div>
      )}

      {/* Remaining items in regular 2-col grid */}
      {rest.map((child, i) => (
        <div key={i}>
          {child}
        </div>
      ))}
    </div>
  );
}
