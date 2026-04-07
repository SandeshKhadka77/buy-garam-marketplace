/**
 * CheckoutStepper.jsx
 *
 * Reusable UI component in frontend/src/components/ui/CheckoutStepper.jsx.
 */
import { NavLink } from 'react-router-dom';
import { FiCheck } from 'react-icons/fi';

const STEPS = [
  { label: 'Shipping', href: '/shipping' },
  { label: 'Payment', href: '/payment' },
  { label: 'Summary', href: '/placeorder' },
];

export default function CheckoutStepper({ currentStep = 1 }) {
  return (
    <div className="flex items-center justify-center w-full max-w-md mx-auto my-8">
      {STEPS.map((step, index) => {
        const stepNumber = index + 1;
        const isCompleted = currentStep > stepNumber;
        const isCurrent = currentStep === stepNumber;

        return (
          <div key={step.label} className="flex items-center w-full">
            <NavLink
              to={isCompleted ? step.href : '#'}
              className={`flex flex-col items-center gap-2 ${!isCompleted ? 'cursor-default' : ''}`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold border-2 transition-colors duration-300
                  ${
                    isCurrent
                      ? 'bg-action-primary border-action-primary text-white'
                      : isCompleted
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'bg-neutral-surface border-neutral-border text-text-secondary'
                  }
                `}
              >
                {isCompleted ? <FiCheck size={22} /> : stepNumber}
              </div>
              <p
                className={`text-xs sm:text-sm font-semibold transition-colors duration-300 ${
                  isCurrent || isCompleted ? 'text-text-primary' : 'text-text-secondary'
                }`}
              >
                {step.label}
              </p>
            </NavLink>

            {/* Connector */}
            {index < STEPS.length - 1 && (
              <div
                className={`flex-1 h-1 mx-2 sm:mx-4 transition-colors duration-500 ${
                  isCompleted ? 'bg-green-500' : 'bg-neutral-border'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

