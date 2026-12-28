/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Embeddable Modular Widget SDK (<veklom-agent-box>) Core Controller.
 * Manages up to 16 concurrent sandboxed instances per host workspace with
 * strict monotonic Epoch fencing and automatic visibility throttling.
 */

export const MAX_WIDGET_INSTANCES = 16;

export interface WidgetInstanceSpec {
  instanceId: string;
  cartridge: string;
  grid: 'none' | 'midnight-dots' | 'drafting-green' | 'blueprint-steel';
  mode: 'watch' | 'studio';
  locale: 'en-CA' | 'fr-CA';
  visible: boolean;
  lastEpoch: number;
}

export class VeklomWidgetPoolManager {
  private readonly instances = new Map<string, WidgetInstanceSpec>();
  private readonly maxInstances: number;

  constructor(maxInstances = MAX_WIDGET_INSTANCES) {
    this.maxInstances = Math.max(1, Math.min(32, maxInstances));
  }

  register(spec: Omit<WidgetInstanceSpec, 'visible' | 'lastEpoch'>): {
    accepted: boolean;
    reason: string;
    activeCount: number;
  } {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(spec.instanceId)) {
      return {
        accepted: false,
        reason: 'Invalid instanceId: use 1..64 alphanumeric/hyphen/underscore characters.',
        activeCount: this.instances.size,
      };
    }
    if (!this.instances.has(spec.instanceId) && this.instances.size >= this.maxInstances) {
      return {
        accepted: false,
        reason: `Widget pool cap reached (${this.maxInstances}/${this.maxInstances}). Unmount an inactive box first.`,
        activeCount: this.instances.size,
      };
    }
    this.instances.set(spec.instanceId, {
      ...spec,
      visible: true,
      lastEpoch: 0,
    });
    return {
      accepted: true,
      reason: 'Registered inside bounded widget pool.',
      activeCount: this.instances.size,
    };
  }

  unregister(instanceId: string): boolean {
    return this.instances.delete(instanceId);
  }

  setVisibility(instanceId: string, visible: boolean): boolean {
    const item = this.instances.get(instanceId);
    if (!item) return false;
    item.visible = visible;
    return true;
  }

  acceptEpochCommand(instanceId: string, eCmd: number): {allowed: boolean; httpStatus: 200 | 423} {
    const item = this.instances.get(instanceId);
    if (!item || !Number.isInteger(eCmd) || eCmd <= item.lastEpoch) {
      return {allowed: false, httpStatus: 423};
    }
    item.lastEpoch = eCmd;
    return {allowed: true, httpStatus: 200};
  }

  list(): WidgetInstanceSpec[] {
    return Array.from(this.instances.values());
  }

  getActiveCount(): number {
    return this.instances.size;
  }
}

export function buildWidgetEmbedSnippet(options: {
  origin: string;
  cartridge: string;
  grid?: string;
  mode?: 'watch' | 'studio';
  locale?: 'en-CA' | 'fr-CA';
}): string {
  const safeOrigin = options.origin.replace(/\/$/, '');
  const cartridge = options.cartridge.replace(/[^a-zA-Z0-9_-]/g, '');
  const grid = (options.grid || 'blueprint-steel').replace(/[^a-zA-Z0-9_-]/g, '');
  const mode = options.mode === 'watch' ? 'watch' : 'studio';
  const locale = options.locale === 'fr-CA' ? 'fr-CA' : 'en-CA';
  return `<script type="module" src="${safeOrigin}/veklom-sdk.js"></script>\n<veklom-agent-box\n  instance-id="box-01"\n  cartridge="${cartridge}"\n  grid="${grid}"\n  mode="${mode}"\n  locale="${locale}"\n  style="display:block;width:100%;height:420px;">\n</veklom-agent-box>`;
}
