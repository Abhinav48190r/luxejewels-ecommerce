const Badge = ({ children, variant = 'gold' }) => {
  const variants = {
    gold: 'bg-gold-500 text-white',
    green: 'bg-green-500 text-white',
    red: 'bg-red-500 text-white',
    blue: 'bg-blue-500 text-white',
    dark: 'bg-charcoal-800 text-white',
    outline: 'border border-gold-500 text-gold-600'
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${variants[variant]}`}>
      {children}
    </span>
  );
};

export default Badge;