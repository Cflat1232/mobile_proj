import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  Dimensions, 
  TouchableWithoutFeedback, 
  PanResponder 
} from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const Bubble = ({ x, y, radius }) => (
  <View style={[
    styles.bubble,
    {
      left: x,
      top: y,
      width: radius * 2,
      height: radius * 2,
      borderRadius: radius,
    }
  ]} />
);

export default function GameScreen() {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [bubbles, setBubbles] = useState([]);
  const [laserVisible, setLaserVisible] = useState(false);
  
  const [gunPosition, setGunPosition] = useState({
    x: screenWidth / 2 - 30,
    y: screenHeight - 70,
    angle: 0
  });
  
  const gunWidth = 60;
  const gunHeight = 60;
  
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        if (!gameStarted || gameOver) return;
        
        let newX = gunPosition.x + gestureState.dx;
        newX = Math.max(0, Math.min(newX, screenWidth - gunWidth));
        
        const gunCenterX = newX + gunWidth / 2;
        const touchX = evt.nativeEvent.locationX;
        const angle = (touchX - gunCenterX) / 20;
        
        setGunPosition({
          x: newX,
          y: gunPosition.y,
          angle: angle
        });
      },
      onPanResponderRelease: () => {
        setGunPosition(prev => ({
          ...prev,
          angle: 0
        }));
      }
    })
  ).current;

  const bubbleIdRef = useRef(1);
  const timerRef = useRef(null);
  const bubbleTimerRef = useRef(null);
  const laserTimeoutRef = useRef(null);
  
  const handleTap = () => {
    if (!gameStarted || gameOver) return;
    fireLaser();
  };
  
  const fireLaser = () => {
    if (laserTimeoutRef.current) {
      clearTimeout(laserTimeoutRef.current);
    }
    
    setLaserVisible(true);
    
    const gunCenterX = gunPosition.x + gunWidth / 2;
    checkHits(gunCenterX, gunPosition.angle);
    
    laserTimeoutRef.current = setTimeout(() => {
      setLaserVisible(false);
    }, 300);
  };
  
  const checkHits = (laserX, angle) => {
    setBubbles(prevBubbles => {
      const hitBubbleIds = [];
      let hitCount = 0;
      
      const m = Math.tan(-angle * Math.PI / 180);
      const b = screenHeight - 40;
      
      prevBubbles.forEach(bubble => {
        const bubbleCenterX = bubble.x + bubble.radius;
        const bubbleCenterY = bubble.y + bubble.radius;
        
        const distance = Math.abs(m * bubbleCenterX - bubbleCenterY + b) / 
                         Math.sqrt(m * m + 1);
        
        if (distance <= bubble.radius) {
          hitBubbleIds.push(bubble.id);
          hitCount++;
        }
      });
      
      if (hitCount > 0) {
        setScore(prevScore => prevScore + hitCount);
      }
      
      return prevBubbles.filter(bubble => !hitBubbleIds.includes(bubble.id));
    });
  };
  
  const spawnBubble = () => {
    const radius = 30;
    const maxX = screenWidth - (radius * 2);
    const newBubble = {
      id: bubbleIdRef.current++,
      x: Math.random() * maxX,
      y: screenHeight - 100,
      radius: radius,
    };
    
    setBubbles(prev => [...prev, newBubble]);
  };
  
  const startGame = () => {
    setGameStarted(true);
    setGameOver(false);
    setScore(0);
    setTimeLeft(120);
    setBubbles([]);
    setLaserVisible(false);
    setGunPosition({
      x: screenWidth / 2 - 30,
      y: screenHeight - 70,
      angle: 0
    });
    bubbleIdRef.current = 1;
    
    bubbleTimerRef.current = setInterval(spawnBubble, 500);
    
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          clearInterval(bubbleTimerRef.current);
          setGameOver(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };
  
  const resetGame = () => {
    setGameStarted(false);
    setGameOver(false);
    setBubbles([]);
    setScore(0);
    setTimeLeft(120);
    setLaserVisible(false);
    bubbleIdRef.current = 1;
    
    if (timerRef.current) clearInterval(timerRef.current);
    if (bubbleTimerRef.current) clearInterval(bubbleTimerRef.current);
  };
  
  useEffect(() => {
    if (!gameStarted || gameOver) return;
    
    const moveInterval = setInterval(() => {
      setBubbles(prev => {
        const updatedBubbles = prev
          .map(bubble => ({
            ...bubble,
            y: bubble.y - 2,
          }))
          .filter(bubble => bubble.y > -60);
        
        return updatedBubbles;
      });
    }, 16);
    
    return () => clearInterval(moveInterval);
  }, [gameStarted, gameOver]);
  
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (bubbleTimerRef.current) clearInterval(bubbleTimerRef.current);
      if (laserTimeoutRef.current) clearTimeout(laserTimeoutRef.current);
    };
  }, []);
  
  return (
    <View style={styles.container}>
      <TouchableWithoutFeedback onPress={handleTap} disabled={!gameStarted || gameOver}>
        <View style={styles.gameArea}>
          {bubbles.map(bubble => (
            <Bubble
              key={`bubble-${bubble.id}`}
              x={bubble.x}
              y={bubble.y}
              radius={bubble.radius}
            />
          ))}
          
          {laserVisible && (
            <View
              style={[
                styles.laser,
                { 
                  left: gunPosition.x + gunWidth / 2 - 2,
                  transform: [
                    { rotate: `${gunPosition.angle}deg` },
                    { translateX: -2 }
                  ]
                }
              ]}
            />
          )}
          
          <View 
            style={[
              styles.gun, 
              { 
                left: gunPosition.x,
                transform: [{ rotate: `${gunPosition.angle}deg` }]
              }
            ]}
            {...panResponder.panHandlers}
          >
            <View style={styles.gunBase} />
            <View style={styles.gunBarrel} />
          </View>
        </View>
      </TouchableWithoutFeedback>

      <View style={styles.hudContainer}>
        <Text style={styles.scoreText}>Score: {score}</Text>
        <Text style={styles.scoreText}>Time: {timeLeft}s</Text>
      </View>
      
      {!gameStarted && !gameOver && (
        <View style={styles.overlay}>
          <Text style={styles.title}>Bubble Popper</Text>
          <TouchableWithoutFeedback onPress={startGame}>
            <View style={styles.button}>
              <Text style={styles.buttonText}>Start Game</Text>
            </View>
          </TouchableWithoutFeedback>
        </View>
      )}
      
      {gameOver && (
        <View style={styles.overlay}>
          <Text style={styles.title}>Game Over</Text>
          <Text style={styles.scoreText}>Final Score: {score}</Text>
          <TouchableWithoutFeedback onPress={resetGame}>
            <View style={styles.button}>
              <Text style={styles.buttonText}>Play Again</Text>
            </View>
          </TouchableWithoutFeedback>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000033',
  },
  gameArea: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  hudContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'absolute',
    top: 30,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  scoreText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  title: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  gun: {
    position: 'absolute',
    bottom: 10,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
    backgroundColor: '#555',
    borderRadius: 5,
    transformOrigin: 'center bottom',
  },
  gunBase: {
    position: 'absolute',
    bottom: 0,
    width: 40,
    height: 20,
    backgroundColor: '#333',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  gunBarrel: {
    position: 'absolute',
    bottom: 20,
    width: 10,
    height: 30,
    backgroundColor: '#222',
  },
  laser: {
    position: 'absolute',
    bottom: 40,
    width: 4,
    height: screenHeight,
    backgroundColor: '#ff0000',
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 20,
    zIndex: 90,
    transformOrigin: 'center bottom',
  },
  bubble: {
    position: 'absolute',
    backgroundColor: '#1E90FF',
    shadowColor: '#1E90FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 10,
    elevation: 10,
    zIndex: 20,
  },
});