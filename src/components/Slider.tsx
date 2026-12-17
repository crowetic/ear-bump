import * as RadixSlider from '@radix-ui/react-slider';

interface SlideProps {
  value?: number;
  onChange?: (value: number) => void;
  styles?: object;
  label?: string;
  step?: number;
}

const Slider = ({ value = 1, onChange, styles = {}, label = 'Volume', step = 0.1 }: SlideProps) => (
  <RadixSlider.Root className="group relative flex h-10 w-full touch-none select-none items-center"
    value={[value]} onValueChange={(values) => onChange?.(values[0])} max={1} step={step} style={styles}>
    <RadixSlider.Track className="relative h-[2px] grow rounded-full bg-neutral-600">
      <RadixSlider.Range className="absolute h-full rounded-full bg-emerald-500 group-hover:bg-emerald-400" />
    </RadixSlider.Track>
    <RadixSlider.Thumb aria-label={label} className="block h-3 w-3 rounded-full bg-white opacity-0 shadow transition-opacity group-hover:opacity-100 focus:opacity-100 focus:outline focus:outline-2 focus:outline-emerald-400" />
  </RadixSlider.Root>
);

export default Slider;
