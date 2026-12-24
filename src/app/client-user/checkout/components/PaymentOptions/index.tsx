import { faPix } from "@fortawesome/free-brands-svg-icons";
import { faBarcode, faCreditCard } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { clientCardClass } from "@/components/ClientPage";
import React from "react";

export type PaymentMethod = "pix" | "card" | "boleto";

type PaymentOptionsProps = {
  value: PaymentMethod;
  onChange: (value: PaymentMethod) => void;
  disabled?: boolean;
};

const paymentOptions = [
  {
    label: "Pix",
    value: "pix" as PaymentMethod,
    icon: <FontAwesomeIcon icon={faPix} size="xs" />,
  },
  {
    label: "Cartão",
    value: "card" as PaymentMethod,
    icon: <FontAwesomeIcon icon={faCreditCard} size="xs" />,
  },
  {
    label: "Boleto",
    value: "boleto" as PaymentMethod,
    icon: <FontAwesomeIcon icon={faBarcode} size="xs" />,
  },
];

const PaymentOptions: React.FC<PaymentOptionsProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <div className="flex flex-col gap-4">
      <span className="block font-medium text-sm">Forma de pagamento</span>
      <fieldset
        className={`${clientCardClass} flex flex-col gap-4 border-0 p-4 m-0`}
        disabled={disabled}
      >
        {paymentOptions.map((option) => (
          <label
            key={option.value}
            className={`flex items-center gap-4 rounded border border-transparent transition ${
              disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-gray-50"
            }`}
          >
            <div className="p-1 px-2 bg-gray-lightest rounded-lg">{option.icon}</div>
            <span className="flex-1 text-sm text-gray-darkest">{option.label}</span>
            <input
              type="radio"
              name="payment-method"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span
              className={`w-5 h-5 border rounded-full flex items-center justify-center transition-colors ${
                value === option.value ? "border-blue" : "border-gray-light"
              }`}
            >
              {value === option.value && (
                <span className="h-3 w-3 rounded-full bg-blue" />
              )}
            </span>
          </label>
        ))}
      </fieldset>
    </div>
  );
};

export default PaymentOptions;
