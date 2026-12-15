import { Chess, type Color, type Move, type Square } from 'chess.js'
import { useMemo, useState, type CSSProperties } from 'react'
import {
  Chessboard,
  type Arrow,
  type PieceDropHandlerArgs,
  type PieceHandlerArgs,
  type SquareHandlerArgs,
} from 'react-chessboard'
import type { MoveInput } from '../game/useChessGame'
import { PromotionPicker } from './PromotionPicker'

interface GameBoardProps {
  fen: string
  orientation: 'white' | 'black'
  lastMove: Move | null
  /** False while browsing past moves or after the game ended. */
  interactive: boolean
  /** Which side the user may move. 'both' for two players on one screen. */
  movableColor: Color | 'both'
  onMove: (move: MoveInput) => Move | null
  /** Arrows to draw, e.g. the engine's best move. */
  arrows?: Arrow[]
}

const HIGHLIGHT = 'rgba(250, 204, 21, 0.38)'
const SELECTED = 'rgba(250, 204, 21, 0.6)'
const MOVE_DOT = 'radial-gradient(circle, rgba(20, 20, 20, 0.28) 22%, transparent 24%)'
const CAPTURE_RING = 'radial-gradient(circle, transparent 60%, rgba(20, 20, 20, 0.3) 62%)'
const CHECK_GLOW =
  'radial-gradient(circle, rgba(239, 68, 68, 0.95) 0%, rgba(239, 68, 68, 0.55) 40%, transparent 72%)'

/** Selection and pending promotion are tied to the position they were made in. */
type Pinned<T> = { fen: string; value: T }

export function GameBoard({ fen, orientation, lastMove, interactive, movableColor, onMove, arrows }: GameBoardProps) {
  const position = useMemo(() => new Chess(fen), [fen])
  const turn = position.turn()

  const [selection, setSelection] = useState<Pinned<Square> | null>(null)
  const [promotion, setPromotion] = useState<Pinned<{ from: Square; to: Square }> | null>(null)
  const selected = selection?.fen === fen ? selection.value : null
  const pendingPromotion = promotion?.fen === fen ? promotion.value : null

  const canMove = interactive && (movableColor === 'both' || movableColor === turn)
  const isOwnPiece = (pieceType?: string) => pieceType?.[0] === turn

  const targets = useMemo(
    () => (selected ? position.moves({ square: selected, verbose: true }) : []),
    [position, selected],
  )

  const select = (square: Square | null) => setSelection(square ? { fen, value: square } : null)

  /** Plays from→to if legal; asks for the piece first when it is a promotion. */
  const tryMove = (from: Square, to: Square): boolean => {
    const legal = position.moves({ square: from, verbose: true }).filter((m) => m.to === to)
    if (legal.length === 0) return false
    if (legal.some((m) => m.promotion)) {
      setPromotion({ fen, value: { from, to } })
      return false
    }
    return onMove({ from, to }) !== null
  }

  const onSquareClick = ({ piece, square }: SquareHandlerArgs) => {
    if (!canMove || pendingPromotion) return
    const sq = square as Square
    if (selected && targets.some((m) => m.to === sq)) {
      select(null)
      tryMove(selected, sq)
    } else if (piece && isOwnPiece(piece.pieceType) && sq !== selected) {
      select(sq)
    } else {
      select(null)
    }
  }

  const onPieceDrag = ({ square }: PieceHandlerArgs) => {
    if (square) select(square as Square)
  }

  const onPieceDrop = ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) => {
    select(null)
    if (!targetSquare || sourceSquare === targetSquare) return false
    return tryMove(sourceSquare as Square, targetSquare as Square)
  }

  const canDragPiece = ({ piece }: PieceHandlerArgs) =>
    canMove && !pendingPromotion && isOwnPiece(piece.pieceType)

  const squareStyles = useMemo(() => {
    const styles: Record<string, CSSProperties> = {}
    const add = (sq: string, style: CSSProperties) => {
      styles[sq] = { ...styles[sq], ...style }
    }
    if (lastMove) {
      add(lastMove.from, { backgroundColor: HIGHLIGHT })
      add(lastMove.to, { backgroundColor: HIGHLIGHT })
    }
    if (position.inCheck()) {
      const king = position.findPiece({ type: 'k', color: turn })[0]
      if (king) add(king, { backgroundImage: CHECK_GLOW })
    }
    if (selected) {
      add(selected, { backgroundColor: SELECTED })
      for (const m of targets) {
        add(m.to, { backgroundImage: m.isCapture() ? CAPTURE_RING : MOVE_DOT, cursor: 'pointer' })
      }
    }
    return styles
  }, [lastMove, position, turn, selected, targets])

  return (
    <div className="relative">
      <Chessboard
        options={{
          id: 'main-board',
          position: fen,
          boardOrientation: orientation,
          squareStyles,
          lightSquareStyle: { backgroundColor: 'var(--color-board-light)' },
          darkSquareStyle: { backgroundColor: 'var(--color-board-dark)' },
          boardStyle: {
            borderRadius: '6px',
            overflow: 'hidden',
            boxShadow: '0 20px 45px -15px rgba(0, 0, 0, 0.7)',
          },
          dropSquareStyle: { boxShadow: 'inset 0 0 0 4px rgba(250, 250, 250, 0.55)' },
          animationDurationInMs: 180,
          arrows: arrows ?? [],
          allowDragOffBoard: false,
          canDragPiece,
          onPieceDrag,
          onPieceDrop,
          onSquareClick,
        }}
      />
      {pendingPromotion && (
        <PromotionPicker
          color={turn}
          onPick={(piece) => {
            setPromotion(null)
            onMove({ ...pendingPromotion, promotion: piece })
          }}
          onCancel={() => setPromotion(null)}
        />
      )}
    </div>
  )
}
