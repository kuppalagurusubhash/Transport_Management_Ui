import React, { useCallback, useState, createContext, useContext } from 'react';
import {
  orderTotal,
  type Order,
  type OrderStatus,
  type AppNotification,
  type Trip,
  type Lorry,
  type Driver,
  type StoneLine,
  type WorkerPayment,
  type ExpenseReview,
  type LoadingParty,
  type UnloadingParty,
  type StoneSpec,
  type DistrictRate,
  type LoadingPartyPayment,
  type ExpenseCategory,
  type ExpenseLine,
  type ReturnPlanType,
  type ReturnSandLoad,
  type ReturnSandUnload,
  type DirectReturnDetails,
  type VehicleReturnDetails,
  type FinalTripAuditData,
  type TripStatus
} from '../data/types';
import { mockLorries, mockDrivers, mockStoneSpecs, mockDistrictRates } from '../data/mockData';
import { ordersApi, tripsApi, lorriesApi, driversApi, notificationsApi, loadingPartiesApi, unloadingPartiesApi, stoneRatesApi, districtRatesApi } from '../api/index';

interface OrdersContextValue {
  orders: Order[];
  notifications: AppNotification[];
  unreadCount: number;
  trips: Trip[];
  lorries: Lorry[];
  drivers: Driver[];
  loadingParties: LoadingParty[];
  unloadingParties: UnloadingParty[];
  stoneSpecs: StoneSpec[];
  districtRates: DistrictRate[];
  placeOrder: (
    order: Omit<Order, 'id' | 'code' | 'placedAt' | 'status' | 'amountPaid'>
  ) => Order;
  deleteOrder: (orderId: string) => Promise<{ success: boolean; message?: string }>;
  setOrderStatus: (orderId: string, status: OrderStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
  assignOrderToLorry: (orderId: string, lorryId: string, driverId: string) => void;
  assignFleetsToOrder: (
    orderId: string,
    assignments: Array<{
      lorryId: string;
      driverId: string;
      maxSqft?: number;
      origin?: string;
      date?: string;
    }>
  ) => Promise<{ success: boolean; createdTrips: Trip[]; message?: string }>;
  mergeOrdersToFleet: (
    orderIds: string[],
    lorryId: string,
    driverId: string
  ) => Promise<{ success: boolean; tripCode: string }>;
  addLoadToTrip: (
    tripId: string,
    loadingPartyId: string,
    stoneLines: Omit<StoneLine, 'id'>[],
    workerPayments: Omit<WorkerPayment, 'id'>[]
  ) => void;
  dispatchTrip: (tripId: string) => void;
  addLorry: (lorryData: Omit<Lorry, 'id' | 'addedOn'>) => void;
  retireLorry: (id: string) => void;
  updateLorry: (id: string, updates: Partial<Lorry>) => void;
  addDriver: (driverData: Omit<Driver, 'id' | 'tripsCompleted'>) => void;
  updateDriver: (id: string, updates: Partial<Driver>) => void;
  deleteDriver: (id: string, customToken?: string) => Promise<{ success: boolean; message?: string }>;
  addLoadingParty: (partyData: Omit<LoadingParty, 'id' | 'totalPurchased' | 'paid' | 'pending'> & { supervisorUsername?: string }) => void;
  updateLoadingParty: (id: string, updates: Partial<LoadingParty>) => void;
  deleteLoadingParty: (id: string) => void;
  addExpenseToTrip: (tripId: string, label: string, amount: number, category?: ExpenseCategory, receiptUrl?: string, notes?: string) => void;
  addBatchExpensesToTrip: (tripId: string, expenses: Array<{ label: string; amount: number; category?: ExpenseCategory; receiptUrl?: string; notes?: string }>) => void;
  setExpenseReviewStatus: (tripId: string, expenseId: string, review: ExpenseReview) => void;
  updateTripPayments: (tripId: string, partyToDriverCash: number, partyToOwnerPhonePe: number, damagedPieces?: number, damageDeduction?: number) => void;
  auditTripDelivery: (
    tripId: string,
    auditData: {
      unloadingPartyId?: string;
      unloadingLocation?: string;
      unloadedPieces?: number;
      damagedPieces?: number;
      damageDeduction?: number;
      shortageDeduction?: number;
      partyToDriverCash?: number;
      partyToOwnerPhonePe?: number;
      auditNote?: string;
      auditStatus?: 'pending_audit' | 'audited' | 'verified' | 'disputed';
      auditedBy?: string;
      markDelivered?: boolean;
    }
  ) => Promise<void>;
  updateLoadingPartyPayments: (tripId: string, payments: LoadingPartyPayment[]) => void;
  batchUpdateLoadingPartyPayments: (updates: { tripId: string; payments: LoadingPartyPayment[] }[]) => void;
  updateStoneRate: (id: string, rate: number) => void;
  updateDistrictRate: (id: string, rate: number) => void;
  addStoneRate: (stoneRateData: Omit<StoneSpec, 'id'>) => Promise<void>;
  addDistrictRate: (districtRateData: Omit<DistrictRate, 'id'>) => Promise<void>;
  completeTrip: (tripId: string) => void;
  setReturnPlan: (tripId: string, plan: ReturnPlanType) => Promise<void>;
  saveReturnSandLoading: (tripId: string, data: ReturnSandLoad) => Promise<void>;
  saveReturnSandUnloading: (tripId: string, data: ReturnSandUnload) => Promise<void>;
  saveDirectReturn: (tripId: string, data: DirectReturnDetails) => Promise<void>;
  saveVehicleBaseReturn: (tripId: string, data: VehicleReturnDetails) => Promise<void>;
  completeFinalTripAudit: (tripId: string, auditData: FinalTripAuditData) => Promise<void>;
  syncDatabase: () => Promise<void>;
}

const OrdersContext = createContext<OrdersContextValue | null>(null);

let orderSeq = 2052;
let notifSeq = 100;

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [lorries, setLorries] = useState<Lorry[]>(mockLorries);
  const [drivers, setDrivers] = useState<Driver[]>(mockDrivers);
  const [loadingParties, setLoadingParties] = useState<LoadingParty[]>([]);
  const [unloadingParties, setUnloadingParties] = useState<UnloadingParty[]>([]);
  const [stoneSpecs, setStoneSpecs] = useState<StoneSpec[]>(mockStoneSpecs);
  const [districtRates, setDistrictRates] = useState<DistrictRate[]>(mockDistrictRates);

  // Mount API database Synchronization
  const syncDatabase = useCallback(async () => {
    const currentToken = localStorage.getItem('accessToken');
    if (!currentToken) return;

    try {
      console.log("%c[Database Sync] Querying live logistics records from MongoDB...", "color: #d4af37; font-weight: bold;");
      const [
        apiOrders,
        apiTrips,
        apiLorries,
        apiDrivers,
        apiNotifications,
        apiLoadingParties,
        apiUnloadingParties,
        apiStoneSpecs,
        apiDistrictRates
      ] = await Promise.all([
        ordersApi.getAll().catch(() => []),
        tripsApi.getAll().catch(() => []),
        lorriesApi.getAll().catch(() => []),
        driversApi.getAll().catch(() => []),
        notificationsApi.getAll().catch(() => []),
        loadingPartiesApi.getAll().catch(() => []),
        unloadingPartiesApi.getAll().catch(() => []),
        stoneRatesApi.getAll().catch(() => []),
        districtRatesApi.getAll().catch(() => [])
      ]);

      const tripsData = Array.isArray(apiTrips) ? apiTrips : [];
      setTrips(tripsData);

      if (Array.isArray(apiOrders)) {
        const computedOrders = apiOrders.map((order) => {
          const orderTrips = tripsData.filter((t) => t.orderId === order.id || (t.orderIds && t.orderIds.includes(order.id)));
          const totalPaid = orderTrips.reduce((sum, t) => {
            const cash = t.partyToDriverCash || 0;
            const phonepe = t.partyToOwnerPhonePe || 0;
            const deduction = t.damageDeduction || 0;
            return sum + cash + phonepe + deduction;
          }, 0);
          return {
            ...order,
            amountPaid: totalPaid > 0 ? totalPaid : (order.amountPaid || 0)
          };
        });
        setOrders(computedOrders);
      } else {
        setOrders([]);
      }

      setLorries(Array.isArray(apiLorries) ? apiLorries : []);
      setDrivers(Array.isArray(apiDrivers) ? apiDrivers : []);
      setNotifications(Array.isArray(apiNotifications) ? apiNotifications : []);
      setLoadingParties(Array.isArray(apiLoadingParties) ? apiLoadingParties : []);
      setUnloadingParties(Array.isArray(apiUnloadingParties) ? apiUnloadingParties : []);
      setStoneSpecs(Array.isArray(apiStoneSpecs) && apiStoneSpecs.length > 0 ? apiStoneSpecs : mockStoneSpecs);
      setDistrictRates(Array.isArray(apiDistrictRates) && apiDistrictRates.length > 0 ? apiDistrictRates : mockDistrictRates);
      
      console.log("%c[Database Sync] Live state synchronized with database.", "color: #22c55e; font-weight: bold;");
    } catch (err: any) {
      console.warn(`%c[Database Sync] Error during synchronization: ${err.message}`, "color: #ef4444; font-weight: bold;");
    }
  }, []);

  React.useEffect(() => {
    syncDatabase();
  }, [syncDatabase]);

  const placeOrder: OrdersContextValue['placeOrder'] = useCallback((draft) => {
    const id = `o${Date.now()}`;
    const code = `ORD-${orderSeq++}`;
    const order: Order = {
      ...draft,
      id,
      code,
      status: 'placed',
      placedAt: new Date().toISOString(),
      amountPaid: 0
    };
    
    // Optimistic local state update
    setOrders((prev) => [order, ...prev]);

    // Backend database query
    ordersApi.create(order).catch(err => {
      console.warn('[OrdersContext Fallback] Could not persist new order to backend database:', err.message);
    });

    const buyer = unloadingParties.find((up) => up.id === order.unloadingPartyId);
    const notif: AppNotification = {
      id: `n${notifSeq++}`,
      kind: 'order',
      title: `New order · ${code}`,
      body: `${buyer?.name ?? 'A buyer'} (${order.district}) placed an order for ₹${Math.round(orderTotal(order)).toLocaleString('en-IN')}`,
      time: 'just now',
      read: false,
      orderId: id
    };
    setNotifications((prev) => [notif, ...prev]);
    return order;
  }, []);

  const deleteOrder = useCallback(async (orderId: string) => {
    // 1. Optimistic update: remove order immediately from state
    setOrders((prev) => prev.filter((o) => o.id !== orderId));

    // 2. Remove related notifications
    setNotifications((prev) => prev.filter((n) => n.orderId !== orderId));

    // 3. Call backend API with fallback
    try {
      const res = await ordersApi.delete(orderId);
      return res;
    } catch (err: any) {
      console.warn('[OrdersContext Fallback] Backend order delete error, using optimistic local state:', err.message);
      return { success: true, message: 'Order removed locally' };
    }
  }, []);

  const setOrderStatus: OrdersContextValue['setOrderStatus'] = useCallback(
    (orderId, status) => {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          const updatedAmountPaid = status === 'paid' ? orderTotal(o) : o.amountPaid;

          ordersApi.updateStatus(orderId, status, updatedAmountPaid).catch(err => {
            console.warn('[OrdersContext Fallback] Could not update order status in backend database:', err.message);
          });

          return {
            ...o,
            status,
            amountPaid: updatedAmountPaid
          };
        })
      );
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              read: true
            }
          : n
      )
    );
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        read: true
      }))
    );

    // Call API to read all notifications on the backend
    notificationsApi.markAllRead().catch(err => {
      console.warn('[OrdersContext Fallback] Could not read all notifications on backend database:', err.message);
    });
  }, []);

  const assignFleetsToOrder: OrdersContextValue['assignFleetsToOrder'] = useCallback(
    async (orderId: string, assignments: Array<{ lorryId: string; driverId: string; maxSqft?: number; origin?: string; date?: string }>) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) throw new Error('Order not found');
      if (!assignments.length) throw new Error('At least one fleet assignment is required');

      const totalOrderedSqft = order.lines.reduce((s, l) => s + (l.sqftPerPiece || 4) * l.pieces, 0);

      // Try backend multi-fleet API call first
      try {
        const res = await ordersApi.assignFleets(orderId, assignments);
        if (res && res.success) {
          if (Array.isArray(res.createdTrips) && res.createdTrips.length > 0) {
            setTrips((prev) => {
              const existingIds = new Set(prev.map(t => t.id));
              const fresh = res.createdTrips.filter(t => !existingIds.has(t.id));
              return [...fresh, ...prev];
            });
          }
          setOrders((prev) =>
            prev.map((o) => (o.id === orderId ? { ...o, ...res.order } : o))
          );
          assignments.forEach((asg) => {
            setLorries((prev) =>
              prev.map((l) => (l.id === asg.lorryId ? { ...l, driverId: asg.driverId, status: 'active', location: 'Loading — Ramapuram yard' } : l))
            );
            setDrivers((prev) =>
              prev.map((d) => (d.id === asg.driverId ? { ...d, status: 'active', lorryId: asg.lorryId } : d))
            );
          });
          return { success: true, createdTrips: res.createdTrips, message: res.message };
        }
      } catch (err: any) {
        console.warn('[OrdersContext] Backend multi-fleet API call fallback:', err.message);
      }

      // Optimistic / Local Fallback:
      // Deduct already assigned pieces from previous trips for this order
      const existingTrips = trips.filter(t => t.orderId === order.id || (t.orderIds && t.orderIds.includes(order.id)));
      const alreadyAssignedPiecesBySpec = new Map<string, number>();
      existingTrips.forEach(t => {
        const tripLines = t.stoneLines || [];
        let tripSqft = 0;
        tripLines.forEach(tl => {
          const spp = tl.sqftPerPiece || 4;
          const maxFit = Math.floor(Math.max(0, 5000 - tripSqft) / spp);
          const pcs = Math.min(tl.pieces || 0, maxFit);
          if (pcs > 0) {
            tripSqft += pcs * spp;
            const key = `${tl.size}|${tl.thickness}|${tl.finish || 'rough'}`.toLowerCase();
            alreadyAssignedPiecesBySpec.set(key, (alreadyAssignedPiecesBySpec.get(key) || 0) + pcs);
          }
        });
      });

      let poolLines = order.lines.map(l => {
        const key = `${l.size}|${l.thickness}|${l.finish || 'rough'}`.toLowerCase();
        const used = alreadyAssignedPiecesBySpec.get(key) || 0;
        const remainingPcs = Math.max(0, l.pieces - used);
        alreadyAssignedPiecesBySpec.set(key, Math.max(0, used - l.pieces));
        return { ...l, pieces: remainingPcs };
      }).filter(l => l.pieces > 0);

      // If all lines were formally absorbed by an un-split legacy trip, compute residual pieces for remaining sqft
      if (poolLines.length === 0 && totalOrderedSqft > 5000 && existingTrips.length < Math.ceil(totalOrderedSqft / 5000)) {
        const remSqftNeeded = Math.max(0, totalOrderedSqft - (existingTrips.length * 5000));
        poolLines = order.lines.map(l => {
          const spp = l.sqftPerPiece || 4;
          const neededPcs = Math.min(l.pieces, Math.ceil(remSqftNeeded / spp));
          return { ...l, pieces: neededPcs };
        }).filter(l => l.pieces > 0);
      }

      const newTrips: Trip[] = [];
      let totalAssignedSqft = existingTrips.reduce((sum, t) => {
        const s = t.stoneLines.reduce((sq, sl) => sq + (sl.sqftPerPiece || 4) * sl.pieces, 0);
        return sum + Math.min(5000, s > 0 ? s : 5000);
      }, 0);

      for (let i = 0; i < assignments.length; i++) {
        if (!poolLines.length) break;
        const asg = assignments[i];
        const lorry = lorries.find(l => l.id === asg.lorryId);
        const lorryCap = asg.maxSqft || lorry?.capacitySqft || 5000;
        let remainingCap = lorryCap;
        const packedLines: any[] = [];
        const nextPool: any[] = [];

        for (const line of poolLines) {
          const spp = line.sqftPerPiece || 4;
          const maxPcs = Math.floor(remainingCap / spp);
          const takePcs = Math.min(line.pieces, maxPcs);
          const remPcs = line.pieces - takePcs;

          if (takePcs > 0) {
            packedLines.push({
              id: `sl-${Date.now()}-${i}-${packedLines.length}`,
              loadingPartyId: asg.origin || 'Ramapuram',
              size: line.size,
              thickness: line.thickness,
              finish: line.finish,
              sqftPerPiece: spp,
              pieces: takePcs,
              ratePerSqft: line.ratePerSqft,
              orderId: order.id,
              unloadingPartyId: order.unloadingPartyId
            });
            remainingCap -= takePcs * spp;
            totalAssignedSqft += takePcs * spp;
          }
          if (remPcs > 0) {
            nextPool.push({
              ...line,
              pieces: remPcs
            });
          }
        }
        poolLines = nextPool;

        const tripCode = `TRP-${1043 + trips.length + i}`;
        
        // Inherit carry forward cash / advance from previous trip if driver/lorry completed a prior trip
        const prevDriverTrip = trips.find(
          (t) =>
            (t.driverId === asg.driverId || t.lorryId === asg.lorryId) &&
            (t.status === 'completed' || t.status === 'delivered' || t.status === 'returned_to_base' || !!t.finalAudit)
        );
        const openingAdvance =
          prevDriverTrip?.driverClosingBalanceForwarded ??
          prevDriverTrip?.finalAudit?.driverClosingBalanceForwarded ??
          0;

        const newTrip: Trip = {
          id: `t-${Date.now()}-${i + 1}`,
          code: tripCode,
          lorryId: asg.lorryId,
          driverId: asg.driverId,
          origin: asg.origin || 'Ramapuram',
          unloadingPartyId: order.unloadingPartyId,
          status: 'loading',
          date: asg.date || new Date().toISOString().split('T')[0],
          stoneLines: packedLines,
          workerPayments: [],
          expenses: [],
          amountPaid: 0,
          driverOpeningBalance: openingAdvance,
          orderId: order.id,
          orderIds: [order.id]
        };
        newTrips.push(newTrip);

        // Update lorry & driver
        setLorries((prev) =>
          prev.map((l) => (l.id === asg.lorryId ? { ...l, driverId: asg.driverId, status: 'active', location: 'Loading — Ramapuram yard' } : l))
        );
        setDrivers((prev) =>
          prev.map((d) => (d.id === asg.driverId ? { ...d, status: 'active', lorryId: asg.lorryId } : d))
        );
      }

      setTrips((prev) => [...newTrips, ...prev]);

      const remSqft = Math.max(0, totalOrderedSqft - totalAssignedSqft);
      const isFully = remSqft <= 0;

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                tripIds: Array.from(new Set([...(o.tripIds || []), ...newTrips.map(t => t.id)])),
                status: isFully ? 'confirmed' : 'partially_dispatched',
                assignedSqft: totalAssignedSqft,
                remainingSqft: remSqft,
                totalSqft: totalOrderedSqft
              }
            : o
        )
      );

      const notif: AppNotification = {
        id: `n${notifSeq++}`,
        kind: 'order',
        title: `Multi-Fleet Split Dispatch (${newTrips.length} Fleets)`,
        body: `Order #${order.code} (${totalOrderedSqft.toLocaleString('en-IN')} sqft) assigned across ${newTrips.length} fleet(s). ${remSqft > 0 ? `${remSqft.toLocaleString('en-IN')} sqft remaining for next fleet.` : '100% assigned.'}`,
        time: 'just now',
        read: false,
        orderId: order.id
      };
      setNotifications((prev) => [notif, ...prev]);

      return { success: true, createdTrips: newTrips };
    },
    [orders, lorries, drivers, trips]
  );

  const assignOrderToLorry = useCallback((orderId: string, lorryId: string, driverId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const totalOrderedSqft = order.lines.reduce((s, l) => s + (l.sqftPerPiece || 4) * l.pieces, 0);

    // If order exceeds 5000 sqft, cap this lorry to 5000 sqft (or lorry capacity) and preserve remaining
    if (totalOrderedSqft > 5000) {
      const lorry = lorries.find(l => l.id === lorryId);
      const maxCap = lorry ? Math.min(lorry.capacitySqft, 5000) : 5000;
      assignFleetsToOrder(orderId, [{ lorryId, driverId, maxSqft: maxCap }]);
      return;
    }

    // Standard assignment for orders <= 5000 sqft
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'confirmed' } : o))
    );

    ordersApi.updateStatus(orderId, 'confirmed').catch(err => {
      console.warn('[OrdersContext Fallback] Could not persist order status update to confirmed on database backend:', err.message);
    });

    // 2. Update Lorry
    setLorries((prev) =>
      prev.map((l) =>
        l.id === lorryId
          ? {
              ...l,
              driverId,
              status: 'active',
              location: 'Loading — Ramapuram yard'
            }
          : l
      )
    );

    // 3. Update Driver
    setDrivers((prev) =>
      prev.map((d) =>
        d.id === driverId
          ? { ...d, status: 'active', lorryId }
          : d
      )
    );

    // Persist Lorry and Driver updates to backend
    lorriesApi.update(lorryId, {
      driverId,
      status: 'active',
      location: 'Loading — Ramapuram yard'
    }).catch(err => {
      console.warn('[OrdersContext Fallback] Could not update lorry status on backend database:', err.message);
    });

    driversApi.update(driverId, {
      status: 'active',
      lorryId
    }).catch(err => {
      console.warn('[OrdersContext Fallback] Could not update driver status on backend database:', err.message);
    });

    // 4. Create Trip
    setTrips((prev) => {
      // Find latest previous trip for this driver/lorry to inherit carried forward cash float
      const prevDriverTrip = prev.find(
        (t) =>
          (t.driverId === driverId || t.lorryId === lorryId) &&
          (t.status === 'completed' || t.status === 'delivered' || t.status === 'returned_to_base' || !!t.finalAudit)
      );
      const openingBalance =
        prevDriverTrip?.driverClosingBalanceForwarded ??
        prevDriverTrip?.finalAudit?.driverClosingBalanceForwarded ??
        0;

      const tripCode = `TRP-${1043 + prev.length}`;
      const newTrip: Trip = {
        id: `t-${Date.now()}`,
        code: tripCode,
        lorryId,
        driverId,
        origin: 'Ramapuram',
        unloadingPartyId: order.unloadingPartyId,
        status: 'loading',
        date: new Date().toISOString().split('T')[0],
        stoneLines: [],
        workerPayments: [],
        expenses: [],
        amountPaid: 0,
        driverOpeningBalance: openingBalance,
        orderId
      };

      // Backend database query
      tripsApi.create(newTrip).catch(err => {
        console.warn('[OrdersContext Fallback] Could not persist new trip to backend database:', err.message);
      });

      const buyerName = unloadingParties.find((up) => up.id === order.unloadingPartyId)?.name || 'Buyer';
      const plate = lorries.find((l) => l.id === lorryId)?.plate || 'Lorry';
      const notif: AppNotification = {
        id: `n${notifSeq++}`,
        kind: 'order',
        title: `Lorry ${plate} Assigned`,
        body: `Assigned for ${buyerName} (${order.district}). Pending loading in Ramapuram.`,
        time: 'just now',
        read: false,
        orderId
      };
      setNotifications((prevNotifs) => [notif, ...prevNotifs]);

      return [newTrip, ...prev];
    });
  }, [orders, lorries]);

  const mergeOrdersToFleet: OrdersContextValue['mergeOrdersToFleet'] = useCallback(
    async (orderIds: string[], lorryId: string, driverId: string) => {
      if (!orderIds.length || !lorryId || !driverId) {
        throw new Error('Please select at least one order, a lorry, and a driver.');
      }

      // 1. Confirm all merged orders in local state
      setOrders((prev) =>
        prev.map((o) => (orderIds.includes(o.id) ? { ...o, status: 'confirmed' } : o))
      );

      orderIds.forEach((id) => {
        ordersApi.updateStatus(id, 'confirmed').catch((err) => {
          console.warn('[OrdersContext Fallback] Could not confirm order:', err.message);
        });
      });

      // 2. Update Lorry status to active and location to Ramapuram yard
      setLorries((prev) =>
        prev.map((l) =>
          l.id === lorryId
            ? { ...l, driverId, status: 'active', location: 'Loading — Ramapuram yard' }
            : l
        )
      );
      lorriesApi.update(lorryId, {
        driverId,
        status: 'active',
        location: 'Loading — Ramapuram yard'
      }).catch((err) => {
        console.warn('[OrdersContext Fallback] Could not update lorry status:', err.message);
      });

      // 3. Update Driver
      setDrivers((prev) =>
        prev.map((d) => (d.id === driverId ? { ...d, status: 'active', lorryId } : d))
      );
      driversApi.update(driverId, {
        status: 'active',
        lorryId
      }).catch((err) => {
        console.warn('[OrdersContext Fallback] Could not update driver status:', err.message);
      });

      // 4. Build Multi-Drop Consignment Route Stops (carrying precise remaining balance for each order)
      const selectedOrders = orders.filter((o) => orderIds.includes(o.id));
      const dropStops = selectedOrders.map((ord) => {
        const buyer = unloadingParties.find((up) => up.id === ord.unloadingPartyId);
        const totalPieces = ord.lines.reduce((acc, l) => acc + l.pieces, 0);
        const totalOrdSqft = ord.lines.reduce((acc, l) => acc + (l.sqft || (l.sqftPerPiece || 4) * l.pieces), 0);

        // Calculate already loaded sqft across existing trips (capped at 5,000 sqft per trip)
        const ordTrips = trips.filter((t) => t.orderId === ord.id || (t.orderIds && t.orderIds.includes(ord.id)));
        let loaded = 0;
        for (const t of ordTrips) {
          let tripSqft = 0;
          if (t.isConsolidated && t.dropStops) {
            const stop = t.dropStops.find((s) => s.orderId === ord.id);
            tripSqft = stop?.sqft || 0;
          } else if (t.stoneLines && t.stoneLines.length > 0) {
            const orderLines = t.orderId === ord.id ? t.stoneLines : t.stoneLines.filter((l: any) => l.orderId === ord.id);
            tripSqft = orderLines.reduce((s: number, l: any) => s + (l.sqftPerPiece || 4) * l.pieces, 0);
          }
          if (tripSqft === 0) {
            const unassignedRemaining = Math.max(0, totalOrdSqft - loaded);
            tripSqft = Math.min(5000, unassignedRemaining);
          }
          loaded += Math.min(5000, tripSqft);
        }

        const remSqft = Math.max(0, totalOrdSqft - loaded);
        const effectiveSqft = remSqft > 0 ? remSqft : totalOrdSqft;
        const effectivePieces = totalOrdSqft > 0 ? Math.max(1, Math.round((effectiveSqft / totalOrdSqft) * totalPieces)) : totalPieces;

        return {
          orderId: ord.id,
          unloadingPartyId: ord.unloadingPartyId,
          buyerName: buyer?.name || 'Buyer',
          district: ord.district,
          pieces: effectivePieces,
          sqft: effectiveSqft,
          status: 'pending'
        };
      });

      const uniqueUnloadingParties = Array.from(new Set(selectedOrders.map((o) => o.unloadingPartyId)));
      const primaryOrder = selectedOrders[0];
      let createdCode = '';

      // 5. Pre-pack stone lines for ALL consolidated orders into this trip
      const consolidatedStoneLines: StoneLine[] = [];
      selectedOrders.forEach((ord) => {
        const stop = dropStops.find((s) => s.orderId === ord.id);
        const targetSqft = stop?.sqft ?? ord.lines.reduce((s, l) => s + (l.sqft || (l.sqftPerPiece || 4) * l.pieces), 0);
        let remainingStopSqft = targetSqft;

        ord.lines.forEach((line) => {
          if (remainingStopSqft <= 0 && targetSqft > 0) return;
          const spp = line.sqftPerPiece || 4;
          const maxPcs = Math.floor(remainingStopSqft / spp);
          const takePcs = stop ? Math.min(line.pieces, Math.max(1, maxPcs)) : line.pieces;

          if (takePcs > 0) {
            consolidatedStoneLines.push({
              id: `sl-${ord.id}-${line.id}-${Date.now()}`,
              loadingPartyId: 'Ramapuram',
              size: line.size,
              thickness: line.thickness,
              finish: line.finish,
              sqftPerPiece: spp,
              pieces: takePcs,
              ratePerSqft: line.ratePerSqft,
              orderId: ord.id,
              orderCode: ord.code,
              unloadingPartyId: ord.unloadingPartyId
            });
            remainingStopSqft -= takePcs * spp;
          }
        });
      });

      setTrips((prev) => {
        const prevDriverTrip = prev.find(
          (t) =>
            (t.driverId === driverId || t.lorryId === lorryId) &&
            (t.status === 'completed' || t.status === 'delivered' || t.status === 'returned_to_base' || !!t.finalAudit)
        );
        const openingBalance =
          prevDriverTrip?.driverClosingBalanceForwarded ??
          prevDriverTrip?.finalAudit?.driverClosingBalanceForwarded ??
          0;

        const tripCode = `TRP-${1043 + prev.length}`;
        createdCode = tripCode;

        const newTrip: Trip = {
          id: `t-${Date.now()}`,
          code: tripCode,
          lorryId,
          driverId,
          origin: 'Ramapuram',
          unloadingPartyId: primaryOrder?.unloadingPartyId || '',
          unloadingPartyIds: uniqueUnloadingParties,
          status: 'loading',
          date: new Date().toISOString().split('T')[0],
          stoneLines: consolidatedStoneLines,
          workerPayments: [],
          expenses: [],
          amountPaid: 0,
          driverOpeningBalance: openingBalance,
          orderId: primaryOrder?.id,
          orderIds,
          isConsolidated: true,
          dropStops
        };

        tripsApi.create(newTrip).catch((err) => {
          console.warn('[OrdersContext Fallback] Could not persist consolidated trip:', err.message);
        });

        const lorryPlate = lorries.find((l) => l.id === lorryId)?.plate || 'Lorry';
        const driverName = drivers.find((d) => d.id === driverId)?.name || 'Driver';
        const districtsText = Array.from(new Set(selectedOrders.map((o) => o.district))).join(' & ');

        const notif: AppNotification = {
          id: `n${notifSeq++}`,
          kind: 'trip',
          title: `Consolidated Trip · ${tripCode}`,
          body: `Merged ${orderIds.length} orders for ${districtsText} into ${lorryPlate} (${driverName}). Multi-drop delivery route scheduled.`,
          time: 'just now',
          read: false,
          orderId: primaryOrder?.id
        };
        setNotifications((prevNotifs) => [notif, ...prevNotifs]);

        return [newTrip, ...prev];
      });

      return { success: true, tripCode: createdCode };
    },
    [orders, lorries, drivers, unloadingParties]
  );

  const addLoadToTrip = useCallback((
    tripId: string,
    loadingPartyId: string,
    stoneLines: Omit<StoneLine, 'id'>[],
    workerPayments: Omit<WorkerPayment, 'id'>[]
  ) => {
    const linesWithId = stoneLines.map((line, idx) => ({
      ...line,
      id: `sl-${Date.now()}-${idx}`
    }));

    const workersWithId = workerPayments.map((w, idx) => ({
      ...w,
      id: `w-${Date.now()}-${idx}`
    }));

    let updatedTrip: Trip | null = null;

    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        
        updatedTrip = {
          ...t,
          stoneLines: [...t.stoneLines, ...linesWithId],
          workerPayments: [...t.workerPayments, ...workersWithId]
        };
        return updatedTrip;
      })
    );

    // Persist changes to backend database
    if (updatedTrip) {
      tripsApi.update(tripId, { 
        stoneLines: (updatedTrip as Trip).stoneLines, 
        workerPayments: (updatedTrip as Trip).workerPayments 
      }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not persist load line updates on database backend:', err.message);
      });
    }

    const loadingPartyName = loadingParties.find((lp) => lp.id === loadingPartyId)?.name || 'Ramapuram Loading Party';
    const notif: AppNotification = {
      id: `n${notifSeq++}`,
      kind: 'order',
      title: `Load Added`,
      body: `${loadingPartyName} loaded stones onto lorry.`,
      time: 'just now',
      read: false
    };
    setNotifications((prev) => [notif, ...prev]);
  }, []);

  const dispatchTrip = useCallback((tripId: string) => {
    let orderIdToUpdate: string | undefined;
    let targetTrip: Trip | null = null;
    let nextTrips: Trip[] = [];

    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        orderIdToUpdate = t.orderId;

        // Update lorry location locally and on backend
        setLorries((lorriesPrev) =>
          lorriesPrev.map((l) => {
            if (l.id === t.lorryId) {
              lorriesApi.update(l.id, { location: `En route — dispatched from Ramapuram` }).catch(err => {
                console.warn('[OrdersContext Fallback] Could not persist lorry location update to backend database:', err.message);
              });
              return { ...l, location: `En route — dispatched from Ramapuram` };
            }
            return l;
          })
        );

        targetTrip = {
          ...t,
          status: 'in-transit' as const
        };
        return targetTrip;
      });
      nextTrips = updated;
      return updated;
    });

    // Persist status change to backend database
    if (targetTrip) {
      tripsApi.update(tripId, { status: 'in-transit' }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not persist trip status update to in-transit on database backend:', err.message);
      });
    }

    if (orderIdToUpdate) {
      const targetOrderId = orderIdToUpdate;
      setOrders((prevOrders) =>
        prevOrders.map((o) => {
          if (o.id !== targetOrderId) return o;

          const orderTrips = nextTrips.filter((t) => t.orderId === targetOrderId || (t.orderIds && t.orderIds.includes(targetOrderId)));
          const totalOrdered = o.lines.reduce((sum, line) => sum + line.pieces, 0);
          const totalLoaded = orderTrips.reduce((sum, t) => {
            return sum + t.stoneLines.reduce((s, line) => s + line.pieces, 0);
          }, 0);

          const allTripsDispatchedOrDone = orderTrips.every((t) => t.status !== 'loading');
          const isFullyLoaded = totalLoaded >= totalOrdered;

          let newStatus: OrderStatus = 'confirmed';
          if (isFullyLoaded && allTripsDispatchedOrDone) {
            const allTripsDeliveredOrPaid = orderTrips.every(
              (t) => t.status === 'delivered' || t.status === 'paid'
            );
            newStatus = allTripsDeliveredOrPaid ? 'delivered' : 'dispatched';
          } else {
            newStatus = 'confirmed';
          }

          ordersApi.updateStatus(targetOrderId, newStatus).catch(err => {
            console.warn('[OrdersContext Fallback] Could not persist order status update on database backend:', err.message);
          });
          return { ...o, status: newStatus };
        })
      );
    }

    const notif: AppNotification = {
      id: `n${notifSeq++}`,
      kind: 'order',
      title: `Lorry Dispatched`,
      body: `Loaded lorry has dispatched and is en route to destination.`,
      time: 'just now',
      read: false
    };
    setNotifications((prev) => [notif, ...prev]);
  }, []);

  const addLorry = useCallback((lorryData: Omit<Lorry, 'id' | 'addedOn'>) => {
    const lorryId = `l${Date.now()}`;
    const newLorry: Lorry = {
      ...lorryData,
      id: lorryId,
      addedOn: new Date().toISOString().slice(0, 10)
    };
    setLorries((prev) => [newLorry, ...prev]);

    lorriesApi.create(newLorry).catch(err => {
      console.warn('[OrdersContext Fallback] Could not persist new lorry to backend database:', err.message);
    });

    // Sync assigned driver's state
    const driverId = lorryData.driverId;
    if (driverId) {
      // Unassign this driver from any other lorry
      setLorries((prev) =>
        prev.map((l) => {
          if (l.id !== lorryId && l.driverId === driverId) {
            lorriesApi.update(l.id, { driverId: null }).catch(err => {
              console.warn('[OrdersContext Fallback] Could not unassign driver from other lorry on backend:', err.message);
            });
            return { ...l, driverId: null };
          }
          return l;
        })
      );

      // Assign driver to this new lorry
      setDrivers((prev) =>
        prev.map((d) => (d.id === driverId ? { ...d, lorryId, status: 'active' } : d))
      );
      driversApi.update(driverId, { lorryId, status: 'active' }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not update driver status on backend database:', err.message);
      });
    }
  }, []);

  const retireLorry = useCallback((id: string) => {
    setLorries((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              status: 'sold' as const,
              driverId: null
            }
          : l
      )
    );

    lorriesApi.update(id, { status: 'sold', driverId: null }).catch(err => {
      console.warn('[OrdersContext Fallback] Could not persist retired lorry status to backend database:', err.message);
    });
  }, []);

  const updateLorry = useCallback((id: string, updates: Partial<Lorry>) => {
    let oldDriverId: string | null = null;
    let newDriverId: string | null | undefined = updates.driverId;

    setLorries((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        oldDriverId = l.driverId;
        return { ...l, ...updates };
      })
    );

    lorriesApi.update(id, updates).catch(err => {
      console.warn('[OrdersContext Fallback] Could not update lorry on backend:', err.message);
    });

    // Sync Driver relations
    if (newDriverId !== undefined && newDriverId !== oldDriverId) {
      // 1. Unassign old driver
      if (oldDriverId) {
        setDrivers((prev) =>
          prev.map((d) => (d.id === oldDriverId ? { ...d, lorryId: null, status: 'idle' } : d))
        );
        driversApi.update(oldDriverId, { lorryId: null, status: 'idle' }).catch(err => {
          console.warn('[OrdersContext Fallback] Could not update old driver state on backend:', err.message);
        });
      }

      // 2. Assign new driver
      if (newDriverId) {
        // Unassign this new driver from any other lorry
        setLorries((prev) =>
          prev.map((l) => {
            if (l.id !== id && l.driverId === newDriverId) {
              lorriesApi.update(l.id, { driverId: null }).catch(err => {
                console.warn('[OrdersContext Fallback] Could not unassign driver from other lorry on backend:', err.message);
              });
              return { ...l, driverId: null };
            }
            return l;
          })
        );

        // Update driver state
        setDrivers((prev) =>
          prev.map((d) => (d.id === newDriverId ? { ...d, lorryId: id, status: 'active' } : d))
        );
        driversApi.update(newDriverId, { lorryId: id, status: 'active' }).catch(err => {
          console.warn('[OrdersContext Fallback] Could not update new driver state on backend:', err.message);
        });
      }
    }
  }, []);

  const addDriver = useCallback((driverData: Omit<Driver, 'id' | 'tripsCompleted'>) => {
    const driverId = `d${Date.now()}`;
    const newDriver: Driver = {
      ...driverData,
      id: driverId,
      tripsCompleted: 0
    };

    setDrivers((prev) => [newDriver, ...prev]);

    driversApi.create(newDriver).catch(err => {
      console.warn('[OrdersContext Fallback] Could not create new driver on backend:', err.message);
    });

    // If a lorry is assigned during driver creation, sync its state
    const lorryId = driverData.lorryId;
    if (lorryId) {
      // 1. Unassign any other driver from this lorry
      setDrivers((prev) =>
        prev.map((d) => {
          if (d.id !== driverId && d.lorryId === lorryId) {
            driversApi.update(d.id, { lorryId: null, status: 'idle' }).catch(err => {
              console.warn('[OrdersContext Fallback] Could not unassign lorry from other driver on backend:', err.message);
            });
            return { ...d, lorryId: null, status: 'idle' as const };
          }
          return d;
        })
      );

      // 2. Assign driver to this lorry
      setLorries((prev) =>
        prev.map((l) => (l.id === lorryId ? { ...l, driverId } : l))
      );
      lorriesApi.update(lorryId, { driverId }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not update lorry driver state on backend:', err.message);
      });
    }
  }, []);

  const updateDriver = useCallback((id: string, updates: Partial<Driver>) => {
    let oldLorryId: string | null = null;
    let newLorryId: string | null | undefined = updates.lorryId;

    setDrivers((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        oldLorryId = d.lorryId;
        return { ...d, ...updates };
      })
    );

    // Call API to update driver on backend
    driversApi.update(id, updates).catch(err => {
      console.warn('[OrdersContext Fallback] Could not update driver on backend:', err.message);
    });

    // Sync Lorry relations
    if (newLorryId !== undefined && newLorryId !== oldLorryId) {
      // 1. Unassign old lorry
      if (oldLorryId) {
        setLorries((prev) =>
          prev.map((l) => (l.id === oldLorryId ? { ...l, driverId: null } : l))
        );
        lorriesApi.update(oldLorryId, { driverId: null }).catch(err => {
          console.warn('[OrdersContext Fallback] Could not update old lorry state on backend:', err.message);
        });
      }

      // 2. Assign new lorry
      if (newLorryId) {
        // Unassign this new lorry from any other driver
        setDrivers((prev) =>
          prev.map((d) => {
            if (d.id !== id && d.lorryId === newLorryId) {
              driversApi.update(d.id, { lorryId: null, status: 'idle' }).catch(err => {
                console.warn('[OrdersContext Fallback] Could not unassign lorry from other driver on backend:', err.message);
              });
              return { ...d, lorryId: null, status: 'idle' as const };
            }
            return d;
          })
        );

        // Update lorry state
        setLorries((prev) =>
          prev.map((l) => (l.id === newLorryId ? { ...l, driverId: id } : l))
        );
        lorriesApi.update(newLorryId, { driverId: id }).catch(err => {
          console.warn('[OrdersContext Fallback] Could not update new lorry driver state on backend:', err.message);
        });
      }
    }
  }, []);

  const deleteDriver = useCallback(async (id: string, customToken?: string) => {
    // 1. Unassign lorry from this driver in local state
    setLorries((prev) =>
      prev.map((l) => (l.driverId === id ? { ...l, driverId: null } : l))
    );

    // 2. Remove driver from local state
    setDrivers((prev) => prev.filter((d) => d.id !== id));

    // 3. Call backend API
    try {
      const res = await driversApi.delete(id, customToken);
      return res;
    } catch (err: any) {
      console.warn('[OrdersContext] Backend driver delete error:', err.message);
      throw err;
    }
  }, []);

  const addLoadingParty = useCallback((partyData: Omit<LoadingParty, 'id' | 'totalPurchased' | 'paid' | 'pending'> & { supervisorUsername?: string }) => {
    const partyId = `lp${Date.now()}`;
    const newParty: LoadingParty = {
      ...partyData,
      id: partyId,
      totalPurchased: 0,
      paid: 0,
      pending: 0
    };

    setLoadingParties((prev) => [...prev, newParty]);

    loadingPartiesApi.create(newParty).catch(err => {
      console.warn('[OrdersContext Fallback] Could not create loading party on backend:', err.message);
    });
  }, []);

  const updateLoadingParty = useCallback((id: string, updates: Partial<LoadingParty>) => {
    setLoadingParties((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );

    loadingPartiesApi.update(id, updates).then((res) => {
      if (res) {
        setLoadingParties((prev) =>
          prev.map((p) => (p.id === id ? res : p))
        );
      }
    }).catch(err => {
      console.warn('[OrdersContext Fallback] Could not update loading party on backend:', err.message);
    });
  }, []);

  const deleteLoadingParty = useCallback((id: string) => {
    setLoadingParties((prev) => prev.filter((p) => p.id !== id));

    loadingPartiesApi.delete(id).catch(err => {
      console.warn('[OrdersContext Fallback] Could not delete loading party on backend:', err.message);
    });
  }, []);

  const updateStoneRate = useCallback((id: string, rate: number) => {
    setStoneSpecs((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ratePerSqft: rate } : s))
    );

    stoneRatesApi.update(id, rate).catch(err => {
      console.warn('[OrdersContext Fallback] Could not update stone rate on backend:', err.message);
    });
  }, []);

  const updateDistrictRate = useCallback((id: string, rate: number) => {
    setDistrictRates((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ratePerSqft: rate } : r))
    );

    districtRatesApi.update(id, rate).catch(err => {
      console.warn('[OrdersContext Fallback] Could not update district rate on backend:', err.message);
    });
  }, []);

  const addStoneRate = useCallback(async (stoneRateData: Omit<StoneSpec, 'id'>) => {
    try {
      const res = await stoneRatesApi.create(stoneRateData);
      if (res && res.success && res.data) {
        setStoneSpecs((prev) => [...prev, res.data]);
      } else {
        const fallbackRate: StoneSpec = {
          ...stoneRateData,
          id: `sp-${Date.now()}`
        };
        setStoneSpecs((prev) => [...prev, fallbackRate]);
      }
    } catch (err: any) {
      console.warn('[OrdersContext Fallback] Could not create stone rate on backend, updating locally:', err.message);
      const fallbackRate: StoneSpec = {
        ...stoneRateData,
        id: `sp-${Date.now()}`
      };
      setStoneSpecs((prev) => [...prev, fallbackRate]);
    }
  }, []);

  const addDistrictRate = useCallback(async (districtRateData: Omit<DistrictRate, 'id'>) => {
    try {
      const res = await districtRatesApi.create(districtRateData);
      if (res && res.success && res.data) {
        setDistrictRates((prev) => [...prev, res.data]);
      } else {
        const fallbackRate: DistrictRate = {
          ...districtRateData,
          id: `dr-${Date.now()}`
        };
        setDistrictRates((prev) => [...prev, fallbackRate]);
      }
    } catch (err: any) {
      console.warn('[OrdersContext Fallback] Could not create district rate on backend, updating locally:', err.message);
      const fallbackRate: DistrictRate = {
        ...districtRateData,
        id: `dr-${Date.now()}`
      };
      setDistrictRates((prev) => [...prev, fallbackRate]);
    }
  }, []);

  const addExpenseToTrip = useCallback((
    tripId: string,
    label: string,
    amount: number,
    category?: ExpenseCategory,
    receiptUrl?: string,
    notes?: string
  ) => {
    let updatedTrip: Trip | null = null;
    
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        
        const newExpense: ExpenseLine = {
          id: `e-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          label: label.trim(),
          amount,
          review: 'pending',
          category: category || 'other',
          receiptUrl,
          notes,
          recordedAt: new Date().toISOString()
        };

        updatedTrip = {
          ...t,
          expenses: [...t.expenses, newExpense]
        };
        return updatedTrip;
      })
    );

    // Persist to backend database
    if (updatedTrip) {
      tripsApi.update(tripId, { expenses: (updatedTrip as Trip).expenses }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not save new expense on backend database:', err.message);
      });
    }
  }, []);

  const addBatchExpensesToTrip = useCallback((
    tripId: string,
    newExpenses: Array<{
      label: string;
      amount: number;
      category?: ExpenseCategory;
      receiptUrl?: string;
      notes?: string;
    }>
  ) => {
    if (!newExpenses || newExpenses.length === 0) return;

    let updatedTrip: Trip | null = null;
    const now = new Date().toISOString();

    const preparedExpenses: ExpenseLine[] = newExpenses.map((e, idx) => ({
      id: `e-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
      label: e.label.trim(),
      amount: Number(e.amount),
      review: 'pending' as const,
      category: e.category || 'other',
      receiptUrl: e.receiptUrl,
      notes: e.notes || 'Analyzed from driver handwritten paper chit',
      recordedAt: now
    }));

    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        
        updatedTrip = {
          ...t,
          expenses: [...t.expenses, ...preparedExpenses]
        };
        return updatedTrip;
      })
    );

    // Persist to backend database
    if (updatedTrip) {
      tripsApi.update(tripId, { expenses: (updatedTrip as Trip).expenses }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not save batch expenses on backend database:', err.message);
      });
    }

    // Add activity notification for owner
    const totalBatchSum = newExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
    const notif: AppNotification = {
      id: `n${notifSeq++}`,
      kind: 'order',
      title: `Driver Uploaded Handwritten Expenses`,
      body: `${preparedExpenses.length} expense items totaling ₹${totalBatchSum.toLocaleString('en-IN')} extracted from driver paper slip and noted for audit.`,
      time: 'just now',
      read: false
    };
    setNotifications((prev) => [notif, ...prev]);
  }, []);

  const setExpenseReviewStatus = useCallback((tripId: string, expenseId: string, review: ExpenseReview) => {
    let updatedTrip: Trip | null = null;
    
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        
        updatedTrip = {
          ...t,
          expenses: t.expenses.map((e) =>
            e.id === expenseId ? { ...e, review } : e
          )
        };
        return updatedTrip;
      })
    );

    // Persist to backend database
    if (updatedTrip) {
      tripsApi.update(tripId, { expenses: (updatedTrip as Trip).expenses }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not update expense review status on backend database:', err.message);
      });
    }
  }, []);

  const updateTripPayments = useCallback((tripId: string, partyToDriverCash: number, partyToOwnerPhonePe: number, damagedPieces = 0, damageDeduction = 0) => {
    let updatedTrip: Trip | null = null;
    let orderIdToUpdate: string | undefined;
    let nextTrips: Trip[] = [];
    
    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        orderIdToUpdate = t.orderId;
        
        updatedTrip = {
          ...t,
          partyToDriverCash,
          partyToOwnerPhonePe,
          damagedPieces,
          damageDeduction,
          amountPaid: partyToDriverCash + partyToOwnerPhonePe
        };
        return updatedTrip;
      });
      nextTrips = updated;
      return updated;
    });

    // Persist to backend database
    if (updatedTrip) {
      tripsApi.update(tripId, {
        partyToDriverCash,
        partyToOwnerPhonePe,
        damagedPieces,
        damageDeduction,
        amountPaid: partyToDriverCash + partyToOwnerPhonePe
      }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not update trip payment details on backend database:', err.message);
      });
    }

    // Sync corresponding order's amountPaid
    if (orderIdToUpdate) {
      const targetOrderId = orderIdToUpdate;
      setOrders((prevOrders) =>
        prevOrders.map((o) => {
          if (o.id !== targetOrderId) return o;

          const orderTrips = nextTrips.filter((t) => t.orderId === targetOrderId || (t.orderIds && t.orderIds.includes(targetOrderId)));
          const totalOrderPaid = orderTrips.reduce((sum, t) => {
            const cash = t.id === tripId ? partyToDriverCash : (t.partyToDriverCash || 0);
            const phonepe = t.id === tripId ? partyToOwnerPhonePe : (t.partyToOwnerPhonePe || 0);
            const deduction = t.id === tripId ? damageDeduction : (t.damageDeduction || 0);
            return sum + cash + phonepe + deduction;
          }, 0);

          const isPaid = totalOrderPaid >= orderTotal(o);
          const newStatus: OrderStatus = isPaid ? 'paid' : o.status;

          ordersApi.updateStatus(targetOrderId, newStatus, totalOrderPaid).catch(err => {
            console.warn('[OrdersContext Fallback] Could not update order payments/status on backend database:', err.message);
          });

          return {
            ...o,
            amountPaid: totalOrderPaid,
            status: newStatus
          };
        })
      );
    }
  }, []);

  const auditTripDelivery = useCallback(async (
    tripId: string,
    auditData: {
      unloadingPartyId?: string;
      unloadingLocation?: string;
      unloadedPieces?: number;
      damagedPieces?: number;
      damageDeduction?: number;
      shortageDeduction?: number;
      partyToDriverCash?: number;
      partyToOwnerPhonePe?: number;
      auditNote?: string;
      auditStatus?: 'pending_audit' | 'audited' | 'verified' | 'disputed';
      auditedBy?: string;
      markDelivered?: boolean;
    }
  ) => {
    let updatedTrip: Trip | null = null;
    let orderIdToUpdate: string | undefined;
    let nextTrips: Trip[] = [];

    const cash = Number(auditData.partyToDriverCash || 0);
    const phonepe = Number(auditData.partyToOwnerPhonePe || 0);
    const totalCollected = cash + phonepe;
    const damaged = Number(auditData.damagedPieces || 0);
    const damageDed = Number(auditData.damageDeduction || 0);
    const shortageDed = Number(auditData.shortageDeduction || 0);

    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        orderIdToUpdate = t.orderId;

        const newStatus = auditData.markDelivered 
          ? (t.status === 'paid' ? 'paid' : 'delivered')
          : t.status;

        updatedTrip = {
          ...t,
          unloadingPartyId: auditData.unloadingPartyId || t.unloadingPartyId,
          unloadingLocation: auditData.unloadingLocation || t.unloadingLocation,
          unloadedPieces: auditData.unloadedPieces !== undefined ? auditData.unloadedPieces : t.unloadedPieces,
          damagedPieces: damaged,
          damageDeduction: damageDed,
          shortageDeduction: shortageDed,
          partyToDriverCash: cash,
          partyToOwnerPhonePe: phonepe,
          amountPaid: totalCollected,
          auditNote: auditData.auditNote || t.auditNote,
          auditStatus: auditData.auditStatus || 'audited',
          auditedAt: new Date().toISOString(),
          auditedBy: auditData.auditedBy || 'Admin Auditor',
          status: newStatus
        };
        return updatedTrip;
      });
      nextTrips = updated;
      return updated;
    });

    // Persist to backend database
    if (updatedTrip) {
      try {
        await tripsApi.update(tripId, {
          unloadingPartyId: (updatedTrip as Trip).unloadingPartyId,
          unloadingLocation: (updatedTrip as Trip).unloadingLocation,
          unloadedPieces: (updatedTrip as Trip).unloadedPieces,
          damagedPieces: (updatedTrip as Trip).damagedPieces,
          damageDeduction: (updatedTrip as Trip).damageDeduction,
          shortageDeduction: (updatedTrip as Trip).shortageDeduction,
          partyToDriverCash: (updatedTrip as Trip).partyToDriverCash,
          partyToOwnerPhonePe: (updatedTrip as Trip).partyToOwnerPhonePe,
          amountPaid: (updatedTrip as Trip).amountPaid,
          auditNote: (updatedTrip as Trip).auditNote,
          auditStatus: (updatedTrip as Trip).auditStatus,
          auditedAt: (updatedTrip as Trip).auditedAt,
          auditedBy: (updatedTrip as Trip).auditedBy,
          status: (updatedTrip as Trip).status
        });
      } catch (err: any) {
        console.warn('[OrdersContext Fallback] Could not persist delivery audit to database:', err.message);
      }

      // Add audit log notification for owner
      const targetTrip = updatedTrip as Trip;
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `Delivery Audit Saved: #${targetTrip.code}`,
          body: `Unloaded in ${targetTrip.unloadingLocation || 'Kerala'} — ${targetTrip.unloadedPieces} sound pcs, ${targetTrip.damagedPieces || 0} damaged, ₹${(targetTrip.amountPaid || 0).toLocaleString('en-IN')} collected.`,
          time: 'Just now',
          read: false,
          kind: 'payment'
        },
        ...prev
      ]);
    }

    // Sync corresponding order if exists
    if (orderIdToUpdate) {
      const targetOrderId = orderIdToUpdate;
      setOrders((prevOrders) =>
        prevOrders.map((o) => {
          if (o.id !== targetOrderId) return o;

          const orderTrips = nextTrips.filter((t) => t.orderId === targetOrderId || (t.orderIds && t.orderIds.includes(targetOrderId)));
          const totalOrderPaid = orderTrips.reduce((sum, t) => {
            const c = t.id === tripId ? cash : (t.partyToDriverCash || 0);
            const p = t.id === tripId ? phonepe : (t.partyToOwnerPhonePe || 0);
            const d = t.id === tripId ? (damageDed + shortageDed) : ((t.damageDeduction || 0) + (t.shortageDeduction || 0));
            return sum + c + p + d;
          }, 0);

          const isPaid = totalOrderPaid >= orderTotal(o);
          const newOrderStatus: OrderStatus = isPaid ? 'paid' : o.status;

          ordersApi.updateStatus(targetOrderId, newOrderStatus, totalOrderPaid).catch(err => {
            console.warn('[OrdersContext Fallback] Could not update order payments/status on backend database:', err.message);
          });

          return {
            ...o,
            amountPaid: totalOrderPaid,
            status: newOrderStatus
          };
        })
      );
    }
  }, []);

  const updateLoadingPartyPayments = useCallback((tripId: string, payments: LoadingPartyPayment[]) => {
    let updatedTrip: Trip | null = null;

    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;

        updatedTrip = {
          ...t,
          loadingPartyPayments: payments
        };
        return updatedTrip;
      })
    );

    // Persist to backend database
    if (updatedTrip) {
      tripsApi.update(tripId, {
        loadingPartyPayments: payments
      }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not update loading party payments on backend database:', err.message);
      });
    }
  }, []);

  const batchUpdateLoadingPartyPayments = useCallback((updates: { tripId: string; payments: LoadingPartyPayment[] }[]) => {
    setTrips((prev) =>
      prev.map((t) => {
        const update = updates.find((u) => u.tripId === t.id);
        if (!update) return t;
        return {
          ...t,
          loadingPartyPayments: update.payments
        };
      })
    );

    updates.forEach((update) => {
      tripsApi.update(update.tripId, {
        loadingPartyPayments: update.payments
      }).catch((err) => {
        console.warn('[OrdersContext Fallback] Could not update loading party payments in batch on database backend:', err.message);
      });
    });
  }, []);

  const completeTrip = useCallback((tripId: string) => {
    let targetTrip: Trip | null = null;
    let orderIdToUpdate: string | undefined;
    let nextTrips: Trip[] = [];

    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        orderIdToUpdate = t.orderId;

        // Check if there are other active trips (status loading or in-transit) for this lorry or driver
        const hasOtherActiveTripsForLorry = prev.some(
          (otherTrip) =>
            otherTrip.id !== tripId &&
            otherTrip.lorryId === t.lorryId &&
            (otherTrip.status === 'loading' || otherTrip.status === 'in-transit')
        );

        const hasOtherActiveTripsForDriver = prev.some(
          (otherTrip) =>
            otherTrip.id !== tripId &&
            otherTrip.driverId === t.driverId &&
            (otherTrip.status === 'loading' || otherTrip.status === 'in-transit')
        );

        // 1. Reset Lorry status to idle and location to depot ONLY if no other active trips exist
        if (!hasOtherActiveTripsForLorry) {
          setLorries((lorriesPrev) =>
            lorriesPrev.map((l) => {
              if (l.id === t.lorryId) {
                lorriesApi.update(l.id, { status: 'idle', location: `Depot — Ramapuram` }).catch(err => {
                  console.warn('[OrdersContext Fallback] Could not update lorry status to idle:', err.message);
                });
                return { ...l, status: 'idle', location: `Depot — Ramapuram` };
              }
              return l;
            })
          );
        }

        // 2. Reset Driver status to idle ONLY if no other active trips exist
        if (!hasOtherActiveTripsForDriver) {
          setDrivers((driversPrev) =>
            driversPrev.map((d) => {
              if (d.id === t.driverId) {
                driversApi.update(d.id, { status: 'idle' }).catch(err => {
                  console.warn('[OrdersContext Fallback] Could not update driver status to idle:', err.message);
                });
                return { ...d, status: 'idle' };
              }
              return d;
            })
          );
        }

        targetTrip = {
          ...t,
          status: 'delivered' as const
        };
        return targetTrip;
      });
      nextTrips = updated;
      return updated;
    });

    // 3. Persist status change to backend database
    if (targetTrip) {
      tripsApi.update(tripId, { status: 'delivered' }).catch(err => {
        console.warn('[OrdersContext Fallback] Could not complete trip:', err.message);
      });
    }

    // 4. Update order status if trip is linked to an order
    if (orderIdToUpdate) {
      const targetOrderId = orderIdToUpdate;
      setOrders((prevOrders) =>
        prevOrders.map((o) => {
          if (o.id !== targetOrderId) return o;

          const orderTrips = nextTrips.filter((t) => t.orderId === targetOrderId || (t.orderIds && t.orderIds.includes(targetOrderId)));
          const totalOrdered = o.lines.reduce((sum, line) => sum + line.pieces, 0);
          const totalLoaded = orderTrips.reduce((sum, t) => {
            return sum + t.stoneLines.reduce((s, line) => s + line.pieces, 0);
          }, 0);

          const allTripsDispatchedOrDone = orderTrips.every((t) => t.status !== 'loading');
          const isFullyLoaded = totalLoaded >= totalOrdered;

          let newStatus: OrderStatus = 'confirmed';
          if (isFullyLoaded && allTripsDispatchedOrDone) {
            const allTripsDeliveredOrPaid = orderTrips.every(
              (t) => t.status === 'delivered' || t.status === 'paid'
            );
            newStatus = allTripsDeliveredOrPaid ? 'delivered' : 'dispatched';
          } else {
            newStatus = 'confirmed';
          }

          ordersApi.updateStatus(targetOrderId, newStatus).catch(err => {
            console.warn('[OrdersContext Fallback] Could not update order status to delivered:', err.message);
          });
          return { ...o, status: newStatus };
        })
      );
    }

    const notif: AppNotification = {
      id: `n${notifSeq++}`,
      kind: 'order',
      title: `Trip Completed`,
      body: `Trip ${targetTrip ? (targetTrip as Trip).code : ''} has been successfully delivered and completed.`,
      time: 'just now',
      read: false
    };
    setNotifications((prev) => [notif, ...prev]);
  }, []);

  const setReturnPlan = useCallback(async (tripId: string, plan: ReturnPlanType) => {
    const nextStatus: TripStatus = plan === 'sand_return' ? 'return_sand_loading' : 'direct_return';
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          returnPlan: plan,
          status: nextStatus
        };
      })
    );
    try {
      await tripsApi.update(tripId, { returnPlan: plan, status: nextStatus });
    } catch (err: any) {
      console.warn('Could not update return plan:', err.message);
    }
  }, []);

  const saveReturnSandLoading = useCallback(async (tripId: string, data: ReturnSandLoad) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          returnSandLoad: data,
          returnPlan: 'sand_return',
          status: 'return_loaded'
        };
      })
    );
    try {
      await tripsApi.update(tripId, { returnSandLoad: data, returnPlan: 'sand_return', status: 'return_loaded' });
    } catch (err: any) {
      console.warn('Could not update return sand load:', err.message);
    }
  }, []);

  const saveReturnSandUnloading = useCallback(async (tripId: string, data: ReturnSandUnload) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          returnSandUnload: data,
          status: 'sand_unloaded'
        };
      })
    );
    try {
      await tripsApi.update(tripId, { returnSandUnload: data, status: 'sand_unloaded' });
    } catch (err: any) {
      console.warn('Could not update return sand unload:', err.message);
    }
  }, []);

  const saveDirectReturn = useCallback(async (tripId: string, data: DirectReturnDetails) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          directReturnDetails: data,
          returnPlan: 'direct_return',
          status: 'direct_return'
        };
      })
    );
    try {
      await tripsApi.update(tripId, { directReturnDetails: data, returnPlan: 'direct_return', status: 'direct_return' });
    } catch (err: any) {
      console.warn('Could not update direct return:', err.message);
    }
  }, []);

  const saveVehicleBaseReturn = useCallback(async (tripId: string, data: VehicleReturnDetails) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          vehicleReturnDetails: data,
          status: 'returned_to_base'
        };
      })
    );
    try {
      await tripsApi.update(tripId, { vehicleReturnDetails: data, status: 'returned_to_base' });
    } catch (err: any) {
      console.warn('Could not update vehicle base return:', err.message);
    }
  }, []);

  const completeFinalTripAudit = useCallback(async (tripId: string, auditData: FinalTripAuditData) => {
    let targetTrip: Trip | null = null;
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        setLorries((lorriesPrev) =>
          lorriesPrev.map((l) => (l.id === t.lorryId ? { ...l, status: 'idle', location: 'Depot — Kadapa' } : l))
        );
        setDrivers((driversPrev) =>
          driversPrev.map((d) => (d.id === t.driverId ? { ...d, status: 'idle' } : d))
        );
        targetTrip = {
          ...t,
          finalAudit: auditData,
          status: 'completed',
          completedDate: auditData.completedDate,
          completedTime: auditData.completedTime,
          completedBy: auditData.auditedBy || 'Owner'
        };
        return targetTrip;
      })
    );

    try {
      await tripsApi.update(tripId, {
        finalAudit: auditData,
        status: 'completed',
        completedDate: auditData.completedDate,
        completedTime: auditData.completedTime,
        completedBy: auditData.auditedBy || 'Owner'
      });
      if (targetTrip) {
        lorriesApi.update((targetTrip as Trip).lorryId, { status: 'idle', location: 'Depot — Kadapa' }).catch(() => {});
        driversApi.update((targetTrip as Trip).driverId, { status: 'idle' }).catch(() => {});
      }
    } catch (err: any) {
      console.warn('Could not persist final trip audit:', err.message);
    }

    setNotifications((prev) => [
      {
        id: `notif-audit-${Date.now()}`,
        title: `Round Trip Completed & Audited`,
        body: `Trip #${tripId} closed. Vehicle returned to Kadapa base and full P&L verified.`,
        time: 'Just now',
        read: false,
        kind: 'payment'
      },
      ...prev
    ]);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <OrdersContext.Provider
      value={{
        orders,
        notifications,
        unreadCount,
        trips,
        lorries,
        drivers,
        loadingParties,
        unloadingParties,
        placeOrder,
        deleteOrder,
        setOrderStatus,
        markNotificationRead,
        markAllRead,
        assignOrderToLorry,
        assignFleetsToOrder,
        mergeOrdersToFleet,
        addLoadToTrip,
        dispatchTrip,
        addLorry,
        retireLorry,
        updateLorry,
        addDriver,
        updateDriver,
        deleteDriver,
        addLoadingParty,
        updateLoadingParty,
        deleteLoadingParty,
        addExpenseToTrip,
        addBatchExpensesToTrip,
        setExpenseReviewStatus,
        updateTripPayments,
        auditTripDelivery,
        updateLoadingPartyPayments,
        batchUpdateLoadingPartyPayments,
        completeTrip,
        setReturnPlan,
        saveReturnSandLoading,
        saveReturnSandUnloading,
        saveDirectReturn,
        saveVehicleBaseReturn,
        completeFinalTripAudit,
        stoneSpecs,
        districtRates,
        updateStoneRate,
        updateDistrictRate,
        addStoneRate,
        addDistrictRate,
        syncDatabase
      }}>
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders(): OrdersContextValue {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error('useOrders must be used within OrdersProvider');
  return ctx;
}