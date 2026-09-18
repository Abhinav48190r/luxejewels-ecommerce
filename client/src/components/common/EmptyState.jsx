import { Package } from 'lucide-react';

const EmptyState = ({
  icon: Icon = Package,
  title = 'No items found',
  description = 'Try adjusting your search or filters.',
  action
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <div className="p-4 bg-gray-100 rounded-full mb-4">
        <Icon size={48} className="text-gray-400" />
      </div>
      <h3 className="text-xl font-semibold text-charcoal-800 mb-2">{title}</h3>
      <p className="text-gray-600 mb-6 max-w-md">{description}</p>
      {action}
    </div>
  );
};

export default EmptyState;