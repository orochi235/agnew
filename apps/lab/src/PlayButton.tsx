import { useTransportControl, useTrialId } from '@weasel-js/labkit';
import type { ReactNode } from 'react';

/** A button for an action that has to be seen moving: it acts, then plays the
 *  trial's clock if that was paused. Its own component because the transport
 *  re-renders on every frame the clock moves. */
export function PlayButton({
  onPress,
  disabled,
  children,
}: {
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const transport = useTransportControl(useTrialId());
  return (
    <button
      className="ag-btn"
      type="button"
      disabled={disabled}
      onClick={() => {
        onPress();
        transport?.play();
      }}
    >
      {children}
    </button>
  );
}
