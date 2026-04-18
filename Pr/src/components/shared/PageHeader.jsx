import React from 'react';

export default function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
      <div>
        <h1 className="font-heading text-2xl lg:text-3xl font-bold text-foreground">{title}</h1>
        {description && (
          <p className="text-muted-foreground mt-1 text-sm lg:text-base">{description}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}