import React from 'react';

export const Card = ({
  children,
  className = '',
  hover = false,
  glass = false,
  ...props
}) => {
  const cardStyle = glass 
    ? 'glass-card' 
    : 'bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 shadow-md rounded-2xl';
  
  const hoverStyle = hover ? 'glass-card-hover' : '';

  return (
    <div
      className={`${cardStyle} ${hoverStyle} p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
export default Card;
