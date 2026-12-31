import type { Room } from '../types'

interface Props {
  rooms: Room[]
  selected: string | null
  onSelect: (id: string) => void
}

export default function RoomPicker({ rooms, selected, onSelect }: Props) {
  return (
    <div className="room-picker" role="group" aria-label="방 고르기">
      {rooms.map((room) => (
        <button key={room.id} type="button" aria-pressed={room.id === selected} onClick={() => onSelect(room.id)}>
          {room.name}
        </button>
      ))}
    </div>
  )
}
