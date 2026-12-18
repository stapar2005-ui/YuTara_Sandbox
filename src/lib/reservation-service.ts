/**
 * Legacy reservation module retained strictly as a non-transactional compatibility
 * shim. YuTara does NOT collect reservation fees, down payments, or escrow funds.
 */

export const RESERVATION_FEE = 0;
export const RESERVATIONS_DISABLED_NOTICE =
  "Simulation — no money is processed. YuTara does not collect booking fees, down payments, or escrow funds. Use direct buyer inquiries or site-visit requests instead.";

export type ReservationStatus = "CANCELLED" | "EXPIRED";

export type Reservation = {
  id: string;
  propertyId: number;
  buyerId: string;
  status: ReservationStatus;
  reservationFee: 0;
  createdAt: string;
  updatedAt: string;
};

export async function readReservations(): Promise<Reservation[]> {
  return [];
}
