export type Entity = number;
export interface Position { x: number; z: number }
export interface Motion { speed: number; target: Position | null }
export class World {
  private nextId = 1;
  readonly positions = new Map<Entity, Position>();
  readonly motions = new Map<Entity, Motion>();
  spawn(position: Position, speed: number): Entity {
    if (!Number.isFinite(position.x) || !Number.isFinite(position.z) || !Number.isFinite(speed) || speed < 0) throw new Error("Invalid unit");
    const id = this.nextId++;
    this.positions.set(id, {...position});
    this.motions.set(id, {speed, target:null});
    return id;
  }
  remove(id: Entity): void { this.positions.delete(id); this.motions.delete(id); }
  move(id: Entity, target: Position): void {
    const motion = this.motions.get(id);
    if (motion && Number.isFinite(target.x) && Number.isFinite(target.z)) motion.target = {...target};
  }
  step(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    for (const [id,m] of this.motions) {
      const p = this.positions.get(id);
      if (!p || !m.target) continue;
      const dx=m.target.x-p.x, dz=m.target.z-p.z, d=Math.hypot(dx,dz);
      const travel=m.speed*dt;
      if (d<=travel || d<1e-8) { Object.assign(p,m.target); m.target=null; }
      else { p.x+=dx/d*travel; p.z+=dz/d*travel; }
    }
  }
}
