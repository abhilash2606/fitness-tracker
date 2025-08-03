const { Resistance, User } = require("../models");

module.exports = {
  // create Resistance
  createResistance({ body }, res) {
    // Validate required fields
    if (!body.name || !body.weight || !body.sets || !body.reps || !body.date) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Set default values for optional fields
    const resistanceData = {
      name: body.name,
      category: body.category || 'strength',
      muscleGroup: body.muscleGroup || 'other',
      weight: parseFloat(body.weight),
      sets: parseInt(body.sets),
      reps: parseInt(body.reps),
      restPeriod: body.restPeriod ? parseInt(body.restPeriod) : 60,
      notes: body.notes || '',
      date: body.date,
      userId: body.userId
    };

    Resistance.create(resistanceData)
      .then((dbResistanceData) => {
        return User.findOneAndUpdate(
          { _id: body.userId },
          { $push: { resistance: dbResistanceData._id } },
          { new: true }
        )
      })
      .then((dbUserData) => {
        if (!dbUserData) {
          return res.status(404).json({ message: "Resistance created but no user with this id!" });
        }
        res.json({ 
          message: "Resistance successfully created!",
          resistance: dbResistanceData
        });
      })
      .catch((err) => {
        console.error('Error creating resistance:', err);
        res.status(500).json({ 
          message: "Error creating resistance",
          error: err.message 
        });
      });
  },

  // get one Resistance by id
  getResistanceById({ params }, res) {
    Resistance.findOne({ _id: params.id })
      .then((dbResistanceData) => {
        if (!dbResistanceData) {
          return res.status(404).json({ message: "No resistance data found with this id!" });
        }
        res.json(dbResistanceData);
      })
      .catch((err) => res.status(500).json(err));
  },

  // update resistance data
  updateResistance({ params, body }, res) {
    console.log('Updating resistance exercise:', { id: params.id, body });
    
    Resistance.findOneAndUpdate(
      { _id: params.id },
      { $set: body },
      { new: true, runValidators: true }
    )
      .then(dbResistanceData => {
        if (!dbResistanceData) {
          console.log('No resistance data found with id:', params.id);
          return res.status(404).json({ message: 'No resistance data found with this id!' });
        }
        
        console.log('Successfully updated resistance exercise:', dbResistanceData);
        
        // Return the updated resistance data in a consistent format
        res.json({
          _id: dbResistanceData._id,
          name: dbResistanceData.name,
          type: 'resistance',
          date: dbResistanceData.date,
          duration: dbResistanceData.duration,
          weight: dbResistanceData.weight,
          reps: dbResistanceData.reps,
          sets: dbResistanceData.sets,
          completed: dbResistanceData.completed,
          // Include any other fields you need
        });
      })
      .catch(err => {
        console.error('Error updating resistance:', err);
        res.status(500).json({ 
          message: 'Error updating resistance',
          error: err.message 
        });
      });
  },

  // delete resistance data
  deleteResistance({ params }, res) {
    Resistance.findOneAndDelete({ _id: params.id })
      .then((dbResistanceData) => {
        if (!dbResistanceData) {
          res.status(404).json({ message: "No resistance data found with this id!" });
          return;
        }
        // remove resistance on user data
        return User.findOneAndUpdate(
          { resistance: params.id },
          { $pull: { resistance: params.id } },
          { new: true }
        )
      })
      .then((dbUserData) => {
        if (!dbUserData) {
          return res.status(404).json({ message: "Resistance deleted but no user with this id!" });
        }
        res.json({ message: "Resistance successfully deleted!" });
      })
      .catch((err) => res.status(500).json(err));
  },
};
